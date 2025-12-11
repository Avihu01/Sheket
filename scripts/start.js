const cp = require("child_process");

const clientUrl = "http://localhost:3000";
console.log("Sheket client starting at " + clientUrl);
console.log("If the browser doesn't open automatically, visit " + clientUrl);

// Use npx to invoke react-scripts start. Using shell:true helps on Windows.
const child = cp.spawn("npx", ["react-scripts", "start"], {
  stdio: "inherit",
  shell: true
});

child.on("exit", function (code) {
  process.exit(code);
});

child.on("error", function (err) {
  console.error("Failed to start react-scripts:", err);
  process.exit(1);
});