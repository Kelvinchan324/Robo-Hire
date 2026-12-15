const http = require("node:http");
const send = require("next/dist/compiled/send");
const root = require("node:path").resolve(__dirname, "../out");
http.createServer((req, res) => {
  if (!["GET","HEAD"].includes(req.method)) return res.writeHead(405).end();
  send(req, req.url.split("?")[0], {root, index:"index.html", maxAge:0}).pipe(res);
}).listen(4180,"127.0.0.1",()=>console.log("RoboHire preview http://127.0.0.1:4180/"));
