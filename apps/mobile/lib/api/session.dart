import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

/// The server understood the request and refused it, so nothing changed.
class ApiRefusal implements Exception {
  const ApiRefusal(this.status, [this._detail]);

  final int status;
  final Object? _detail;

  /// The server's explanation in Russian, if it gave one.
  String? get message => switch (_detail) {
    final String text => text,
    // FastAPI's own validation messages are in English, so they are not shown.
    List() => 'Проверьте правильность заполнения полей.',
    _ => null,
  };

  @override
  String toString() => 'ApiRefusal($status)';
}

typedef User = ({String name, String email, String position});

enum SessionStatus {
  restoring,

  /// The server did not answer, so it is unknown whether the user is signed in.
  unavailable,
  signedOut,
  signedIn,
}

/// Who is signed in, and the only way to send requests to `apps/api`.
///
/// Anything a request throws except [ApiRefusal] means the outcome is unknown.
class Session extends ChangeNotifier {
  /// Without [tokens] the browser's HTTP-only session cookie is used instead.
  Session(this._client, {required this._tokens});

  final http.Client _client;
  final FlutterSecureStorage? _tokens;
  String? _token;

  SessionStatus get status => _status;
  SessionStatus _status = SessionStatus.restoring;

  /// Set only while signed in. Every sign-in creates a new object.
  User? get user => _user;
  User? _user;

  static const _tokenKey = 'session_token';
  static const _timeout = Duration(seconds: 10);
  static const _apiUrl = String.fromEnvironment('API_URL');

  /// In a browser the API is on the page's own origin; see `web_dev_config.yaml`.
  static final _base = switch (_apiUrl) {
    '' when kIsWeb => Uri.base,
    '' when defaultTargetPlatform == TargetPlatform.android => Uri.parse(
      'http://10.0.2.2:8000',
    ),
    '' => Uri.parse('http://localhost:8000'),
    _ => Uri.parse(_apiUrl),
  };

  /// Continues the session from the last run, if there is one.
  Future<void> restore() async {
    _change(SessionStatus.restoring);
    if (_tokens != null) {
      _token ??= await _storage((tokens) => tokens.read(key: _tokenKey));
      if (_token == null) return _change(SessionStatus.signedOut);
    }
    try {
      _change(SessionStatus.signedIn, _readUser(await _send('GET', 'auth/me')));
    } on ApiRefusal catch (e) {
      if (e.status == 401) return _end();
      _change(SessionStatus.unavailable);
    } on Exception catch (e) {
      debugPrint('The session was not restored: $e');
      _change(SessionStatus.unavailable);
    }
  }

  Future<void> signIn(String email, String password) =>
      _start('auth/login', {'email': email, 'password': password});

  Future<void> register({
    required String name,
    required String email,
    required String password,
    required int positionId,
  }) => _start('auth/register', {
    'name': name,
    'email': email,
    'password': password,
    'position_id': positionId,
  });

  /// Throws if the server did not answer; the user then stays signed in.
  Future<void> signOut() async {
    try {
      await post('auth/logout');
    } on ApiRefusal catch (e) {
      if (e.status != 401) rethrow; // 401: the session has already ended
    }
    await _end();
  }

  /// The positions to choose from when registering.
  Future<List<({int id, String name})>> positions() async => [
    for (final position in await _send('GET', 'positions') as List)
      (id: position['id'] as int, name: position['name'] as String),
  ];

  Future<dynamic> get(String path) => _signedIn('GET', path);

  Future<dynamic> post(
    String path, {
    Object? body,
    Map<String, String> headers = const {},
  }) => _signedIn('POST', path, body: body, headers: headers);

  Future<void> _start(String path, Object body) async {
    final json = await _send('POST', path, body: body);
    final user = _readUser(json['user']);
    if (_tokens != null) {
      final token = _token = json['access_token'] as String;
      await _storage((tokens) => tokens.write(key: _tokenKey, value: token));
    }
    _change(SessionStatus.signedIn, user);
  }

  /// Returns to the sign-in screen when the server says that the session has ended.
  Future<dynamic> _signedIn(
    String method,
    String path, {
    Object? body,
    Map<String, String> headers = const {},
  }) async {
    final user = _user;
    if (user == null) throw const ApiRefusal(401);
    try {
      return await _send(method, path, body: body, headers: headers);
    } on ApiRefusal catch (e) {
      // A late answer must not end the session of whoever signed in since.
      if (e.status == 401 && identical(user, _user)) await _end();
      rethrow;
    }
  }

  Future<void> _end() async {
    _token = null;
    _change(SessionStatus.signedOut);
    await _storage((tokens) => tokens.delete(key: _tokenKey));
  }

  void _change(SessionStatus status, [User? user]) {
    _status = status;
    _user = user;
    notifyListeners();
  }

  /// Broken storage only means that the user has to sign in again next time.
  Future<T?> _storage<T>(
    Future<T?> Function(FlutterSecureStorage tokens) use,
  ) async {
    final tokens = _tokens;
    if (tokens == null) return null;
    try {
      return await use(tokens);
    } on Exception catch (e) {
      debugPrint('Secure storage failed: $e');
      return null;
    }
  }

  Future<dynamic> _send(
    String method,
    String path, {
    Object? body,
    Map<String, String> headers = const {},
  }) async {
    final request = http.Request(method, _base.resolve('/api/$path'));
    if (_token case final token?) {
      request.headers['Authorization'] = 'Bearer $token';
    }
    request.headers.addAll(headers);
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    return _read(
      await _client
          .send(request)
          .then(http.Response.fromStream)
          .timeout(_timeout),
    );
  }
}

User _readUser(dynamic json) => (
  name: json['name'] as String,
  email: json['email'] as String,
  position: json['position']['name'] as String,
);

dynamic _read(http.Response response) {
  final status = response.statusCode;
  if (status >= 500) throw http.ClientException('Server error $status');
  if (status == 204) return null;
  // Decoded before the status check: a proxy's HTML page is not a refusal.
  final body = jsonDecode(utf8.decode(response.bodyBytes));
  if (status >= 400) {
    throw ApiRefusal(status, body is Map ? body['detail'] : null);
  }
  return body;
}
