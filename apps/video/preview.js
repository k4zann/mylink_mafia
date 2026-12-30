// Plays the page in the studio. The voice and effects are planned on the audio clock, and the
// picture follows that clock, so they cannot drift apart. The studio controls it with messages.

(async () => {
  const root = document.getElementById("root");
  const duration = Number(root.dataset.duration);
  const shots = [...document.querySelectorAll(".shot")].map((shot) => Number(shot.dataset.from));
  const audio = new AudioContext();
  let sources = [];
  let time = 0;
  let wanted = false; // the studio asked to play; the browser may still block the sound
  let reported = 0;

  function fit() {
    const scale = Math.min(innerWidth / 1080, innerHeight / 1920);
    Object.assign(root.style, {
      transformOrigin: "0 0",
      transform: `translate(${(innerWidth - 1080 * scale) / 2}px, ${(innerHeight - 1920 * scale) / 2}px) scale(${scale})`,
    });
  }
  addEventListener("resize", fit);
  fit();

  const notice = document.createElement("button");
  notice.textContent = "Нажмите, чтобы включить звук";
  notice.style.cssText =
    "position:fixed;inset:0;border:0;background:rgb(0 0 0/55%);color:white;font:700 18px Rubik;cursor:pointer";
  notice.hidden = true;
  notice.onclick = () => audio.resume();
  document.body.append(notice);

  const send = (message) => parent.postMessage(message, location.origin);

  function report() {
    reported = performance.now();
    const shot = Math.max(0, shots.findLastIndex((start) => start <= time + 0.001));
    send({ type: "time", time, playing: wanted && audio.state === "running", shot });
  }

  async function load(element) {
    const start = Number(element.dataset.start);
    const volume = audio.createGain();
    volume.gain.value = Number(element.dataset.volume);
    volume.connect(audio.destination);
    try {
      const answer = await fetch(element.src);
      return { start, volume, buffer: await audio.decodeAudioData(await answer.arrayBuffer()) };
    } catch {
      return { start, volume, buffer: null }; // better a preview without one sound than none
    }
  }
  const [sounds] = await Promise.all([
    Promise.all([...document.querySelectorAll("audio")].map(load)),
    window.built,
  ]);
  const timeline = window.__timelines.main;

  let zero = 0; // when second 0 of the video is on the audio clock

  function silence() {
    for (const source of sources) source.stop();
    sources = [];
  }

  /** Plans every sound from the current time on. */
  function plan() {
    silence();
    const now = audio.currentTime + 0.03;
    zero = now - time;
    for (const { start, volume, buffer } of sounds) {
      const offset = Math.max(0, time - start);
      if (!buffer || offset >= buffer.duration) continue;
      const source = new AudioBufferSourceNode(audio, { buffer });
      source.connect(volume);
      source.start(Math.max(now, zero + start), offset);
      sources.push(source);
    }
  }

  function show(newTime) {
    time = Math.min(duration, Math.max(0, newTime));
    timeline.time(Math.min(Math.max(time, 0.001), duration - 0.001)); // exactly 0 draws nothing
  }

  function play() {
    if (time >= duration - 0.05) show(0);
    wanted = true;
    plan();
    audio.resume();
    setTimeout(update, 300); // the browser needs a moment to say whether it allows sound
    report();
  }

  function pause() {
    wanted = false;
    silence();
    update();
    report();
  }

  function seek(newTime) {
    show(newTime);
    if (wanted) plan();
    report();
  }

  function update() {
    notice.hidden = !wanted || audio.state === "running";
  }
  audio.onstatechange = () => {
    update();
    report();
  };

  function frame() {
    if (wanted && audio.state === "running") {
      show(audio.currentTime - zero);
      if (time >= duration) pause();
      else if (performance.now() - reported >= 100) report();
    }
    requestAnimationFrame(frame);
  }

  const ready = () => send({ type: "ready", duration, shots });
  addEventListener("message", ({ source, origin, data }) => {
    if (source !== parent || origin !== location.origin) return;
    if (data?.type === "hello") ready();
    if (data?.type === "play") play();
    if (data?.type === "pause") pause();
    if (data?.type === "seek" && Number.isFinite(data.time)) seek(data.time);
  });

  show(0);
  frame();
  ready();
})();
