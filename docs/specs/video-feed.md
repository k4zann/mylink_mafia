# Employee short-video feed: product spec

Items marked **(default)** were chosen while writing this spec and not discussed with the product owner. They can be changed without affecting the rest.

## 1. Problem and goal

Employees open the existing company app to check in, check out and sign documents, then leave. They have no reason to stay.

This product is a vertical short-video feed for employees, similar to Reels or TikTok. People open it because they want to, and talk about it at work: "Did you see today's joke?", "How do you know tomorrow is remote?", "Watch the video on using this tool."

**Goal:** employees use the app more, and by choice.

## 2. Product principles

1. **Watching is optional.** Nothing plays automatically after a work task, and nothing blocks work.
2. **Fun ends, Learning doesn't.** Fun is a small daily set, so it can't take over the workday. Learning has no limit.
3. **Everyone sees the same Fun.** Shared videos are what make conversation possible.
4. **Nothing interrupts scrolling.** There are no quizzes, tests or forms in the feed.
5. **AI never invents company facts.** A video about company news uses only facts an admin entered.
6. **AI-made videos are labelled "AI-made".**

## 3. Users

| Role | Can do |
|---|---|
| Employee | Watch, react, comment, vote, send videos, submit jokes, ask experts questions |
| Expert | Everything an employee can, plus publish expert videos, answer questions and approve safety lessons for their positions |
| Admin | Everything an employee can, plus run the Fun newsroom, create Learning videos, and manage news, users and comments |

Each user has one position. The starting positions are electrician, car sales consultant, warehouse worker, frontend developer and new employee. Admins can add more.

## 4. Features

### 4.1 Sign-in

- The user signs in with an email address and a password. No email is sent.
- To create an account, the user enters an email, a password and a name, and chooses a position.
- An admin resets forgotten passwords.
- New users are employees. An admin can make someone an expert or admin.

**Mobile app:**

- The sign-in screen follows the look of the MyLink Team app, with email only. It links to registration, which asks for the same details as the website.
- "Forgot password" explains that an admin resets it.
- The user stays signed in after closing the app, until the session ends or they sign out. On a phone the session token is kept in the system's secure storage; in a browser the HTTP-only cookie is used.
- When the session ends, the app returns to the sign-in screen.
- The profile tab shows the name, position and a sign-out button. Signing out removes the previous user's data from the app.

**Done when:** a new person can create an account, choose a position and reach the feed, on the website and in the mobile app; a wrong email or password shows a clear error.

### 4.2 Feed

- Full-screen vertical videos, one at a time, with two sections at the top: **Fun** and **Learning**.
- Swipe, mouse wheel and arrow keys move between videos. The visible video plays and all others are paused.
- Tapping pauses or plays. Sound and subtitle choices are remembered.
- Each video shows its title, author or "AI-made" label, topic, and the reaction, comment and send buttons.
- The layout is designed for a phone-sized browser and also works on desktop.
- Every video has its own link, which opens that video after sign-in.
- The mobile app has the same feed in its own tab, "Видео": both sections, search, subtitles, sound, watched marks and the Fun end screen. It has no copy-link button.
- In the mobile app, the video stops when the user opens another tab or leaves the app.

**Done when:** a user can move through 20 videos without two playing at once, a blank screen or lost subtitle settings.

### 4.3 Fun

- Admins publish 3-4 videos a day. The system refuses a fifth.
- Everyone sees the same videos in the same order.
- Content: company news, holidays, announcements, local humour and sketches.
- After the last video, an end screen says: "That's all the fun for today. Want to learn something for your position?" Its button opens Learning.
- A dot on the Fun section shows that there are unwatched videos.
- If nothing is published today, the most recent set stays visible **(default)**.

**Done when:** two users in different positions see an identical Fun set, and both reach the end screen.

### 4.4 Learning

- Shows videos for the user's position plus general knowledge.
- There are no levels. Juniors and seniors in a position see the same videos: basics stay useful to seniors, and advanced videos show juniors where they can go.
- Order: unwatched videos first, newest first. When everything has been watched, older videos repeat, so the feed never ends **(default)**.
- Users can search by words and browse by topic or by any other position.

**Done when:** an electrician and a frontend developer see different Learning feeds, share the general videos and can find each other's videos through browsing.

### 4.5 Social features

- **Reactions:** funny, useful, like. One per person per video; it can be changed or removed.
- **Comments:** appear immediately. Users can delete their own and report others'. Admins can delete any **(default)**.
- **Polls:** a Fun video can have one optional poll. Results appear after voting. Polls are for opinions and jokes, never knowledge tests.
- **Send to a colleague:** choose a person and add an optional note. The recipient sees it in an in-app inbox with an unread count.
- **Most discussed this week:** the video with the most comments and sends in the last 7 days, shown on the Fun end screen.

**Done when:** user A can send a video to user B, and B can open it from the inbox and reply in the comments.

### 4.6 Fun newsroom (admin)

**On hold:** making AI videos, here and in 4.7, is hidden until it no longer needs the Mac to draw pictures. Until then, admins upload ready-made videos.

1. Every morning, AI suggests about 10 video ideas from the calendar, company news entered by admins, and jokes submitted by employees.
2. The admin selects 3-4 and starts production.
3. AI makes each video in stages, and the admin checks and corrects each one before continuing:
   - **Story:** what is said, what is drawn and how it moves.
   - **Pictures:** each can be redrawn, with the same or a new description.
   - **Animation:** a preview with voice plays in the browser before the video is made.
   - **Video:** the finished file.
4. The admin publishes, regenerates or rejects it.

The story and pictures can still be changed during review or after a failure. The video then goes back to the earliest stage that changed, and only what no longer matches is made again (see section 5).

Admins can also write their own idea or request new suggestions at any time.

**Recurring cast:** five cartoon employees with fixed names, personalities, looks and voices appear across Fun videos, so people get to know them. They are invented and must not resemble real employees.

**Done when:** an admin can go from suggested idea to published video without leaving the studio, and the same character looks and sounds the same in every video.

### 4.7 AI Learning videos (admin)

- The admin enters a position and a topic, or pastes source text. AI makes the video in the same four stages as in 4.6.
- The admin can request a batch, such as "20 lessons for electricians". AI proposes the topics, and the admin edits the list before production.
- Each script is checked for safety content: electricity, tools, machinery, lifting, chemicals, vehicles or protective equipment.
  - **Safety lesson:** stays hidden until an expert in that position approves it. If the check is unsure, the video counts as a safety lesson.
  - **Other lesson:** an admin approves it.
- Nothing is published automatically. Published lessons have the "AI-made" label.
- Any user can report a video. A reported safety lesson is hidden until an expert reviews it **(default)**.

**Done when:** a lesson on testing a cable cannot appear in any feed before an expert approves it.

### 4.8 Uploaded videos

**Built so far:** admins and experts upload a ready-made video in the studio, and it is published at once.

- Admins upload to Fun or Learning, for any position or for everyone. Experts upload only Learning videos for their own position.
- MP4, MOV, MKV and WebM up to 3 minutes and 300 MB. Formats that some browsers can't play are converted, and the place of filming is removed.
- The limit of four Fun videos a day applies.
- Admins can delete any video, and experts their own.

**Later, for expert videos:**

1. The expert records in the browser or uploads a file, speaking Russian or Kazakh.
2. AI removes long pauses, creates subtitles, translates them, and suggests a title, topic and positions.
3. The expert reviews the result, corrects any text, and can restore the removed pauses.
4. The expert publishes. No further approval is needed.

**Questions:** employees can ask an expert a question from any Learning video. The expert can answer with a new video, which is linked to the question, and the person who asked is notified in their inbox.

**Impact:** experts see how many people marked their videos "useful".

**Done when:** a raw phone recording becomes a published video with correctable Russian and Kazakh subtitles.

### 4.9 Languages

- The interface and AI voices are in Russian.
- Every video has Russian and Kazakh subtitles that the viewer can switch or turn off.
- Subtitles are separate from the picture, so correcting them never requires rebuilding the video.

## 5. How AI videos are made

Every AI video goes through the same steps. It pauses after steps 1, 2 and 4 until an admin continues.

1. **Story:** Claude returns the drawings and 1-16 short shots. A shot has a spoken line, on-screen text, a place, up to three figures, and how they and the camera move. Movements come from a fixed list. Claude then checks the story for safety content, offensive jokes and company facts missing from the source news.
2. **Pictures:** places are full-screen backgrounds. Figures are people and objects cut out of their background, so they can move separately. A new pose is redrawn from the original figure, which keeps the character the same. Several shots reuse one picture.
3. **Translation:** Claude translates each spoken line into Kazakh.
4. **Voice:** each line becomes a separate audio file. Its length sets the shot length and subtitle timing.
5. **Assembly:** a template combines pictures, motion, on-screen text, voice and sound effects into a vertical 1080×1920 MP4. The studio's preview uses the same template.
6. **Review:** every video waits for a person: an expert in that position for a safety lesson, an admin for the rest.

Claude writes the text online. Pictures, voice and video are made on this Mac.

**Changes:** a change redoes only what depends on it.

| Change | Made again |
|---|---|
| Spoken line | Translation, voice, video |
| Description of a drawing, or a redraw | That picture and the poses based on it, then the video |
| Visual style | All pictures, then the video |
| On-screen text or movement | The video |

Claude also checks the story again after any change except to movement.

**Recurring cast:** each cast member's poses and expressions are generated once, approved by a person and saved with transparent backgrounds. Videos reuse these images.

**Templates:** news, sketch with dialogue, holiday greeting, step-by-step lesson, and tip with illustration.

**Length:** Fun videos are 10-30 seconds and Learning videos 20-60 seconds **(default)**.

**Failures:** each step saves its result, so a retry continues from the failed step. The studio shows the current step and a readable error. An unfinished video never reaches the feed.

## 6. Main data

| Entity | Key contents |
|---|---|
| User profile | Name, email, role, position, subtitle and sound preferences |
| Position | Name, whether the work involves physical risk |
| Video | Section, type (AI or expert), status, title, topic, author, file, cover, length, safety flag, publish date |
| Video position | Which positions a video is for, or general |
| Subtitle track | Video, language, timed lines |
| Story | Drawings, shots and source text |
| Production job | Video, current step, status, error, saved step results |
| Fun idea | Text, source (calendar, news, joke, admin), status |
| News item | Text and date, entered by an admin |
| Cast member | Name, personality, voice, pose images |
| Reaction, comment, poll, vote, send, report, view | User, video and their details |
| Expert question | Employee, expert, source video, text, answer video |

**Production job status:** queued → producing → draft (paused for an admin) → queued again for the next stage; after the last one, waiting for review → published. Or rejected / failed.

**Video status:** unpublished → published, or hidden.

## 7. Starting content

The features are real; only the content is invented. A repeatable command loads it.

- AI creates employees, experts, company news, a calendar, submitted jokes, comments and reactions.
- AI Fun and Learning videos are made by the product's own production process, not added by hand. Every position and general knowledge has at least 10 Learning videos.
- The team records a few real phone clips for expert videos, because that feature needs a real speaker.
- No real employee data or confidential company information is used.

## 8. Tech stack

Everything runs locally on one Mac with free tools, except Claude, which is an online service covered by a subscription or API key.

| Part | Choice | Notes |
|---|---|---|
| Website and studio | Next.js, TypeScript, Tailwind CSS, shadcn/ui | One app; the studio is visible only to experts and admins |
| Data loading | TanStack Query | API types are generated from FastAPI's OpenAPI description |
| Sign-in | Email and password in FastAPI | One sign-in for web and mobile; sessions are stored in PostgreSQL |
| Mobile | Flutter | Created by the mobile developer in `apps/mobile` |
| Backend | Python, FastAPI, SQLAlchemy, Alembic, managed with uv | Holds all product rules and permissions |
| Database | PostgreSQL in Docker | |
| Background jobs | Procrastinate | Uses PostgreSQL, so no extra service; also runs the morning ideas |
| Files | Local folder, served by FastAPI | Must support HTTP range requests so videos can seek |
| Text AI | Claude Opus 5.6 (`claude-opus-5-6`) | See 8.1 |
| Voice | Piper, Russian voices | Natasha (CC BY 4.0) and Dmitri (CC0) allow company use. Ruslan is non-commercial and Irina's licence is unknown |
| Speech recognition | Whisper large-v3 for Russian; `olzhasAl/whisper-large-v3-tulpar` for Kazakh | The expert selects the spoken language |
| Images | mflux with FLUX.2 klein 4B | Runs on Apple Silicon; Apache 2.0, 4-bit weights |
| Video assembly | HyperFrames | Apache 2.0; see 8.2 |
| Trimming and encoding | FFmpeg | H.264 video and AAC audio, prepared for fast start |
| Tests | Pytest, Vitest | Fast unit tests only |

### 8.1 Claude access

All Claude calls go through one backend module with two interchangeable modes:

- **Local subscription:** runs `claude -p` with `--model claude-opus-5-6`, `--output-format json`, `--json-schema` and `--tools ""`. Use it only while the subscription's owner is running the product on their own Mac.
- **API key:** required once other people use the product. Anthropic does not permit routing other users' requests through a personal subscription.

User-submitted text, such as jokes and source material, is passed to Claude as content, never as instructions.

### 8.2 Why HyperFrames and not Remotion

Remotion is free for individuals and for companies with up to 3 employees, so a larger company normally needs a paid licence. HyperFrames does the same job under Apache 2.0.

### 8.3 System layout

- **Next.js** serves the pages and forwards `/api` to FastAPI.
- **FastAPI** handles sign-in. The web app uses an HTTP-only cookie and the mobile app a bearer token, both for the same session. It takes the role and position from its own database, never from the browser.
- **The worker** is a separate Python process that runs production jobs. It runs directly on macOS, not in Docker, because Docker on Mac cannot use the GPU. It runs one image or speech-recognition job at a time to stay within memory.
- **Docker** runs only PostgreSQL.
- Voice, images, speech recognition, assembly, Claude and file storage each sit behind their own small interface, so any tool can be replaced separately.

### 8.4 Check before building on them

These are unproven choices. If one fails, replace only that part.

| Check | If it fails |
|---|---|
| Piper's Russian voices sound good enough for jokes | Try another local Russian voice model |
| FLUX.2 klein runs reliably in 24 GB of memory | Use a smaller or more compressed image model |
| HyperFrames renders 1080×1920 and accepts scene data | Build the same templates with Playwright and FFmpeg |
| Kazakh recognition works on noisy phone recordings | The expert corrects the subtitles by hand |
| Voice and image model licences allow company use | Replace the model before real use |

## 9. Not included

- Quizzes, tests, skill levels and promotion tracking
- Manager dashboards or reports on what individuals watch
- Connections to the existing company app, HR system or LMS
- Complex recommendation algorithms

## 10. Later ideas

- Videos on request: an employee asks a question and gets a video made for them
- A separate feature for testing knowledge
- Kazakh interface and Kazakh AI voices
- Opening the feed from a tab in the existing company app
- Importing real LMS lessons
