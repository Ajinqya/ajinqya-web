// No credentials or entry data are stored in extension storage.
let ready;
function openFrame(workbench) {
  const frame = document.createElement("iframe");
  const origin = new URL(workbench).origin;
  frame.src = workbench + "#quick";
  return new Promise((resolve, reject) => {
    function loaded(event) {
      if (
        event.source !== frame.contentWindow ||
        event.origin !== origin ||
        !["workbench-ready", "workbench-sign-in"].includes(event.data)
      )
        return;
      clearTimeout(timeout);
      window.removeEventListener("message", loaded);
      if (event.data === "workbench-sign-in") {
        frame.remove();
        ready = undefined;
        resolve(null);
      } else resolve(frame.contentWindow);
    }
    const timeout = setTimeout(() => {
      window.removeEventListener("message", loaded);
      frame.remove();
      ready = undefined;
      reject(Error("Workbench unavailable"));
    }, 12000);
    window.addEventListener("message", loaded);
    document.body.append(frame);
  });
}
chrome.runtime.onMessage.addListener(({ target, workbench, message }, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.tab || target !== "receiver") return;
  ready ??= openFrame(workbench);
  ready.then(
    (frame) => {
      if (!frame) return reply("sign-in");
      const channel = new MessageChannel();
      const timeout = setTimeout(() => {
        channel.port1.close();
        ready = undefined;
        document.querySelector("iframe")?.remove();
        reply(false);
      }, 15000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timeout);
        channel.port1.close();
        reply(event.data);
      };
      frame.postMessage(message, new URL(workbench).origin, [channel.port2]);
    },
    () => reply(false),
  );
  return true;
});
