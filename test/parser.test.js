const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {parseElf}=require('../out/parser.js');const fx=n=>path.join(__dirname,'fixtures',n);
test('parseElf executable sample',()=>{const d=parseElf(fs.readFileSync(fx('firmware_app.elf')));assert.ok(d.sections.length>50);assert.ok(d.symbols.length>250);assert.ok(d.totals.flash>0);});
test('parseElf archive sample',()=>{const d=parseElf(fs.readFileSync(fx('libdrivers.a')));assert.ok(d.symbols.length>500);assert.ok(d.fileSize>0);});
