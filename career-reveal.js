(() => {
  const byId = id => document.getElementById(id);
  const form = byId("career-search");
  const input = byId("career-query");
  const panel = byId("career-reveal-test");
  const status = byId("reveal-status");
  const photoInput = byId("reveal-photo");
  const cameraStart = byId("reveal-camera-start");
  const cameraSnap = byId("reveal-camera-snap");
  const camera = byId("reveal-camera");
  const record = byId("reveal-record");
  const show = byId("reveal-show");
  const result = byId("reveal-result");
  const picture = byId("reveal-image");
  const audio = byId("reveal-audio");
  const stage = byId("reveal-stage");
  const backdrop = byId("reveal-backdrop");
  const scenes = new Map([
    ["chef", "chef"],
    ["executive chef", "chef"],
    ["marine biologist", "marine-biologist"],
    ["grave digger", "grave-digger"],
    ["gravedigger", "grave-digger"],
  ]);
  let title = "";
  let photoUrl;
  let audioUrl;
  let cameraStream;
  let recorder;
  let recordingTimer;
  let cameraPending = false;
  let microphonePending = false;

  function updateReady() {
    show.disabled = !photoUrl || !audioUrl || microphonePending || recorder?.state === "recording";
  }

  function setPhoto(blob) {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(blob);
    result.hidden = true;
    status.textContent = "Photo ready.";
    updateReady();
  }

  function closeCamera() {
    cameraStream?.getTracks().forEach(track => track.stop());
    cameraStream = undefined;
    camera.srcObject = null;
    camera.hidden = true;
    cameraSnap.hidden = true;
    cameraStart.disabled = false;
  }

  form.addEventListener("submit", () => {
    const query = input.value.trim();
    if (query.length < 2 || query.length > 100) {
      title = "";
      panel.hidden = true;
      result.hidden = true;
      closeCamera();
      if (recorder?.state === "recording") recorder.stop();
      return;
    }
    title = query;
    byId("career-reveal-heading").textContent = title + " · reveal test";
    byId("reveal-sentence").textContent = "Say one sentence about yourself in this role.";
    panel.hidden = false;
    result.hidden = true;
    status.textContent = "";
  });

  photoInput.addEventListener("change", async () => {
    const photo = photoInput.files[0];
    if (!photo) return;
    if (photo.size > 20 * 1024 * 1024) {
      status.textContent = "Choose a photo smaller than 20 MB.";
      return;
    }
    const testUrl = URL.createObjectURL(photo);
    try {
      const image = new Image();
      image.src = testUrl;
      await image.decode();
      if (photoInput.files[0] !== photo) return;
      closeCamera();
      setPhoto(photo);
    } catch {
      status.textContent = "This photo could not be opened. Try a JPEG or PNG.";
    } finally {
      URL.revokeObjectURL(testUrl);
    }
  });

  cameraStart.addEventListener("click", async () => {
    if (cameraPending) return;
    cameraPending = true;
    cameraStart.disabled = true;
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (!title) return closeCamera();
      camera.srcObject = cameraStream;
      camera.hidden = false;
      await camera.play();
      cameraSnap.hidden = false;
    } catch {
      closeCamera();
      status.textContent = "The camera is unavailable. You can choose a photo instead.";
    } finally {
      cameraPending = false;
    }
  });

  cameraSnap.addEventListener("click", () => {
    if (!camera.videoWidth || !camera.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = camera.videoWidth;
    canvas.height = camera.videoHeight;
    canvas.getContext("2d").drawImage(camera, 0, 0);
    closeCamera();
    canvas.toBlob(blob => {
      if (blob) setPhoto(blob);
      else status.textContent = "The selfie could not be captured. Try again.";
    }, "image/png");
  });

  record.addEventListener("click", async () => {
    if (microphonePending) return;
    if (recorder?.state === "recording") {
      recorder.stop();
      return;
    }
    let stream;
    microphonePending = true;
    record.disabled = true;
    updateReady();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!title) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      recorder = new MediaRecorder(stream);
      const chunks = [];
      let failed = false;
      recorder.addEventListener("dataavailable", event => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener("error", () => { failed = true; });
      recorder.addEventListener("stop", () => {
        clearTimeout(recordingTimer);
        stream.getTracks().forEach(track => track.stop());
        record.textContent = "Record again";
        if (!failed && chunks.length) {
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          audioUrl = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          status.textContent = "Recording ready.";
        } else {
          status.textContent = "The recording could not be saved. Try again.";
        }
        updateReady();
      }, { once: true });
      recorder.start();
      recordingTimer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 30000);
      result.hidden = true;
      record.textContent = "Stop recording";
      status.textContent = "Recording. Press Stop when you finish.";
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      status.textContent = "The microphone is unavailable. Check your browser permissions.";
    } finally {
      microphonePending = false;
      record.disabled = false;
      updateReady();
    }
  });

  show.addEventListener("click", () => {
    if (!title || !photoUrl || !audioUrl) return;
    picture.src = photoUrl;
    audio.src = audioUrl;
    const scene = scenes.get(title.toLowerCase().replace(/[-\s]+/g, " ").trim());
    stage.classList.toggle("has-scene", Boolean(scene));
    backdrop.hidden = !scene;
    if (scene) backdrop.src = "images/career-" + scene + ".webp";
    else backdrop.removeAttribute("src");
    byId("reveal-caption").textContent = title + (scene
      ? " · prepared setting with your original photo and recording"
      : " · photo and voice preview. No prepared setting for this title yet.");
    result.hidden = false;
    status.textContent = "Your test reveal is ready. Press Play to hear your recording.";
  });

  window.addEventListener("pagehide", () => {
    closeCamera();
    if (recorder?.state === "recording") recorder.stop();
  });
})();
