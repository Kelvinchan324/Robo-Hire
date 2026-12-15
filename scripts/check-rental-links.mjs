import assert from "node:assert/strict";
import fs from "node:fs";
import {buildContactLinks,ROBOTS} from "../src/config/site.ts";
const html=fs.readFileSync("out/index.html","utf8");
const picker=html.split('class="picker-list"')[1].split('class="wizard-')[0];
assert.equal((picker.match(/role="switch"/g)||[]).length,4);
for(const robot of ROBOTS)assert.equal(picker.includes('aria-label="'+robot.name+'"'),robot.status!=="developing",robot.name);
const wa="https://wa.me/85291058355",mail="mailto:robo.kelvinchan@gmail.com";
for(const link of [wa,mail])assert.ok(html.includes('href="'+link+'"'),link);
for(const org of ["","A&B + School #1","香港機器人學校","机器人学校"]){
 const text="[ROBO-HIRE] #RH-123456\nUnitree Go2 Pro × 2\n"+org+"\n+852 0000 0000 & 50%?";
 const {whatsappHref,mailtoHref}=buildContactLinks(text,org);
 const w=new URL(whatsappHref),e=new URL(mailtoHref);
 assert.equal(w.origin+w.pathname,wa);
 assert.equal(e.protocol+e.pathname,mail);
 assert.equal(w.searchParams.get("text"),text);
 assert.equal(e.searchParams.get("body"),text);
 assert.equal(e.searchParams.get("subject"),"ROBO-HIRE Robot Rental Inquiry"+(org?" - "+org:""));
}
console.log("Four rental robots, both footer links and four inquiry round trips passed.");
