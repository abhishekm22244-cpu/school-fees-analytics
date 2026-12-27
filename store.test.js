const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createStore}=require('./store');
function fixture(t) {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'feepilot-test-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return {dir,store:createStore(dir)};
}
test('student, invoice, partial payment and persistence',t=>{
 const {dir,store}=fixture(t);
 let s=store.mutate('students',{name:'Test Student',admission:'T-001',grade:'Grade 5'});
 const student=s.students.at(-1);
 s=store.mutate('invoices',{studentId:student.id,amount:10000,discount:1000,category:'Tuition',dueDate:'2030-01-15'});
 const inv=s.invoices.at(-1);
 s=store.mutate('payments',{invoiceId:inv.id,amount:3000,method:'Cash'});
 assert.equal(s.invoices.at(-1).balance,6000);
 assert.equal(s.invoices.at(-1).status,'Partial');
 assert.throws(()=>store.mutate('payments',{invoiceId:inv.id,amount:6001,method:'Cash'}));
 s=store.mutate('payments',{invoiceId:inv.id,amount:6000,method:'UPI'});
 assert.equal(s.invoices.at(-1).status,'Paid');
 assert.equal(createStore(dir).snapshot().invoices.at(-1).balance,0);
});
test('grade generation skips existing invoices',t=>{
 const {store}=fixture(t);
 const body={grade:'Grade 8',category:'Transport',amount:1500,discount:0,dueDate:'2030-02-15'};
 const before=store.snapshot();
 const s=store.mutate('generate',body);
 assert.equal(s.invoices.length-before.invoices.length,before.students.filter(x=>x.grade===body.grade).length);
 assert.throws(()=>store.mutate('generate',body));
});
test('risk scores and reminder drafts',t=>{
 const {store}=fixture(t);
 const s=store.snapshot();
 assert.ok(s.model.trainingRows>=8);
 assert.ok(s.invoices.every(i=>Number.isFinite(i.risk.probability)&&i.risk.probability>=0&&i.risk.probability<=1));
 const inv=s.invoices.find(i=>i.balance>0);
 const next=store.mutate('reminders',{invoiceId:inv.id,message:'Please review your balance.'});
 assert.equal(next.reminders.at(-1).status,'Draft');
});
