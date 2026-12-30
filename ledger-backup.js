const collections=['students','invoices','payments','reminders'];

function makeBackup(snapshot) {
  const ledger=Object.fromEntries(collections.map(key=>[key,snapshot[key]]));
  ledger.invoices=ledger.invoices.map(({paid,balance,status,risk,...invoice})=>invoice);
  ledger.settings=snapshot.settings;
  return {format:'feepilot-ledger',version:1,ledger};
}

function readBackup(backup) {
  const fail=()=>{throw Error('Choose a valid FeePilot ledger backup');};
  if(!backup||backup.format!=='feepilot-ledger'||backup.version!==1||!backup.ledger) fail();
  const ledger=backup.ledger;
  if(collections.some(key=>!Array.isArray(ledger[key]))) fail();
  const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=120;
  const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
  const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
  const ids=key=>{
    const values=ledger[key].map(row=>row?.id);
    if(values.some(v=>!text(v))||new Set(values).size!==values.length) fail();
    return new Set(values);
  };
  const students=ids('students'), invoices=ids('invoices');
  ids('payments');ids('reminders');
  if(!text(ledger.settings?.school)) fail();
  if(ledger.students.some(s=>!text(s.name)||!text(s.admission)||!text(s.grade))) fail();
  if(ledger.invoices.some(i=>!students.has(i.studentId)||!text(i.number)||!text(i.category)||!date(i.dueDate)||i.month!==i.dueDate.slice(0,7)||!money(i.amount)||!money(i.discount)||i.discount>=i.amount)) fail();
  const byInvoice=new Map(ledger.invoices.map(i=>[i.id,i]));
  const paid=new Map();
  for(const p of ledger.payments) {
    if(!invoices.has(p.invoiceId)||byInvoice.get(p.invoiceId).studentId!==p.studentId||!money(p.amount)||!p.amount||!text(p.method)||!date(p.paidAt)||typeof p.late!=='boolean') fail();
    paid.set(p.invoiceId,(paid.get(p.invoiceId)||0)+p.amount);
  }
  if(ledger.invoices.some(i=>(paid.get(i.id)||0)>i.amount-i.discount)) fail();
  if(ledger.reminders.some(r=>!invoices.has(r.invoiceId)||!text(r.message)||!['Draft','Reviewed'].includes(r.status)||!Number.isFinite(Date.parse(r.createdAt)))) fail();
  return structuredClone(Object.fromEntries([...collections,'settings'].map(key=>[key,ledger[key]])));
}
module.exports={makeBackup,readBackup};
