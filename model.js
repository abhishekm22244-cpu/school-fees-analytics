const day=86400000;
function fitRisk(invoices,payments,today) {
  const settled=[];
  for(const inv of invoices) {
    let total=0;
    const ps=payments.filter(p=>p.invoiceId===inv.id).sort((a,b)=>a.paidAt.localeCompare(b.paidAt));
    for(const p of ps) {
      total+=p.amount;
      if(total>=inv.amount-inv.discount) {
        settled.push({id:inv.id,studentId:inv.studentId,due:inv.dueDate,paid:p.paidAt,amount:inv.amount});
        break;
      }
    }
  }
  function historyStats(inv,cutoff) {
    const history=settled.filter(s=>s.studentId===inv.studentId&&s.id!==inv.id&&s.paid<cutoff).sort((a,b)=>b.paid.localeCompare(a.paid)).slice(0,3);
    const late=history.filter(s=>s.paid>s.due).length;
    const delay=history.reduce((n,s)=>n+Math.max(0,(Date.parse(s.paid)-Date.parse(s.due))/day),0);
    return {count:history.length,late,averageDelay:history.length?delay/history.length:0};
  }
  function features(inv,cutoff) {
    const h=historyStats(inv,cutoff);
    return [1,h.count?h.late/h.count:0.25,h.count?Math.min(1,h.averageDelay/30):0,Math.min(3,inv.amount/12000)-1];
  }
  const rows=settled.filter(s=>s.due<today&&s.paid<=today).map(s=>({x:features(s,s.due),y:Number(s.paid>s.due)}));
  const positives=rows.reduce((a,r)=>a+r.y,0);
  const sigmoid=z=>1/(1+Math.exp(-Math.max(-30,Math.min(30,z))));
  let weights=[-0.8,1.5,0.6,0.1];
  const trained=rows.length>=8&&positives>0&&positives<rows.length;
  if(trained) {
    weights=[0,0,0,0];
    for(let step=0;step<700;step++) {
      const g=[0,0,0,0];
      for(const {x,y} of rows) {
        const err=sigmoid(x.reduce((a,v,j)=>a+v*weights[j],0))-y;
        x.forEach((v,j)=>g[j]+=err*v);
      }
      weights=weights.map((w,j)=>w-0.15*(g[j]/rows.length+(j?0.035*w:0)));
    }
  }
  return {
    info:{type:trained?'Logistic regression':'Baseline estimate',trainingRows:rows.length},
    score(inv) {
      const cutoff=inv.dueDate<today?inv.dueDate:today;
      const x=features(inv,cutoff);
      const probability=sigmoid(x.reduce((a,v,j)=>a+v*weights[j],0));
      const daysOverdue=Math.max(0,Math.floor((Date.parse(today)-Date.parse(inv.dueDate))/day));
      const score=Math.min(99,Math.round(probability*100));
      return {score,tier:score>=65?'High':score>=35?'Medium':'Low',daysOverdue,probability,history:historyStats(inv,cutoff)};
    }
  };
}
module.exports={fitRisk};
