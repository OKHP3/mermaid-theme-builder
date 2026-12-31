import { Worker } from "node:worker_threads";

/** Runs a script as its command line does, in a thread of its own and without starting a program. */
export function runCli(script, ...argv) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(script, { argv, stdout: true, stderr: true });
    const output = { stdout: "", stderr: "" };
    const ended = ["stdout", "stderr"].map((name) => {
      worker[name].setEncoding("utf8").on("data", (text) => (output[name] += text));
      return new Promise((done) => worker[name].on("end", done));
    });
    worker.on("error", reject);
    worker.on("exit", (status) => Promise.all(ended).then(() => resolve({ status, ...output })));
  });
}
