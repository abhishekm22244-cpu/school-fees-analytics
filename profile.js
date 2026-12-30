const form=document.querySelector('#profileForm');
const status=document.querySelector('#profileStatus');
function fill(profile) {
  if(profile) for(const key of ['name','email','school']) form.elements[key].value=profile[key];
}
fetch('/api/school-profile').then(async res=>{
  const data=await res.json();
  if(!res.ok) throw Error(data.error);
  fill(data.profile);
}).catch(error=>{status.textContent=error.message||'Unable to load profile';});
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('button');
  button.disabled=true;
  try {
    const res=await fetch('/api/school-profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    const data=await res.json();
    if(!res.ok) throw Error(data.error);
    fill(data.profile);
    status.textContent='Profile saved. Opening dashboard…';
    sessionStorage.setItem('feepilot-profile-saved','1');
    window.location.assign('/dashboard');
  } catch(error) {status.textContent=error.message||'Unable to save profile';}
  finally {button.disabled=false;}
};
