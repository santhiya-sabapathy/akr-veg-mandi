const fs = require("fs");
const h = fs.readFileSync(process.env.TEMP + "/akr.html", "utf8");
const i = h.indexOf("else if(tab==\"ord\")");
console.log("idx", i);
console.log(h.slice(i, i + 1800));
