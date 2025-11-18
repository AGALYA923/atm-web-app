// Basic frontend-only bank app logic with PIN, pages, local persistence

const PIN_CODE = "1234";       // demo PIN - change if you want
const MAX_ATTEMPTS = 3;

let attempts = 0;
let state = {
  balance: 5000,
  history: []  // {type,amount,when,meta}
};

// load from localStorage if available
function loadState(){
  const raw = localStorage.getItem('atm_state_v1');
  if(raw){
    try{
      const s = JSON.parse(raw);
      if(typeof s.balance === 'number') state.balance = s.balance;
      if(Array.isArray(s.history)) state.history = s.history;
    }catch(e){}
  }
  updateUI();
}

function saveState(){
  localStorage.setItem('atm_state_v1', JSON.stringify(state));
}

// UI helpers
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if(el) el.classList.add('active');
  updateUI();
}

function updateUI(){
  // update mini balances across UI
  document.querySelectorAll('#miniBalance, #balanceValue, #balanceValue, #balanceValue').forEach(el=>{
    if(el) el.innerText = '₹' + state.balance;
  });
  const mini = document.getElementById('miniBalance');
  if(mini) mini.innerText = '₹' + state.balance;

  const bal = document.getElementById('balanceValue');
  if(bal) bal.innerText = '₹' + state.balance;

  // update history list
  const histEl = document.getElementById('historyList');
  if(histEl){
    histEl.innerHTML = '';
    if(state.history.length === 0){
      histEl.innerHTML = '<div class="item">No transactions yet.</div>';
    } else {
      state.history.slice().reverse().forEach(it=>{
        const div = document.createElement('div');
        div.className = 'item';
        div.innerHTML = `<div><strong>${it.type}</strong> ₹${it.amount}</div>
                         <div class="time">${new Date(it.when).toLocaleString()} ${it.meta?('- '+it.meta):''}</div>`;
        histEl.appendChild(div);
      });
    }
  }
}

// PIN logic
document.getElementById('pinBtn').addEventListener('click', () => {
  const input = document.getElementById('pinInput').value.trim();
  const msg = document.getElementById('pinMsg');
  if(input === PIN_CODE){
    attempts = 0;
    msg.innerText = '';
    showScreen('homePage');
  } else {
    attempts++;
    if(attempts >= MAX_ATTEMPTS){
      msg.innerText = 'Too many incorrect attempts. Session locked.';
      // optionally disable input
      document.getElementById('pinBtn').disabled = true;
      document.getElementById('pinInput').disabled = true;
    } else {
      msg.innerText = `Incorrect PIN. ${MAX_ATTEMPTS - attempts} attempts left.`;
    }
  }
});

// basic actions
function openPage(pageId){
  // clear page messages and fields
  const page = document.getElementById(pageId);
  if(!page) return;
  page.querySelectorAll('input').forEach(i => i.value = '');
  page.querySelectorAll('.msg').forEach(m => m.innerText = '');
  showScreen(pageId);
}

function backHome(){
  showScreen('homePage');
}

// deposit
function doDeposit(){
  const v = parseFloat(document.getElementById('depositAmt').value);
  const msg = document.getElementById('depositMsg');
  if(!v || v <= 0){
    msg.innerText = 'Enter a valid amount.';
    return;
  }
  state.balance += v;
  state.history.push({type:'Deposit', amount: v, when: Date.now(), meta: null});
  saveState();
  msg.innerText = `Deposited ₹${v}.`;
  setTimeout(()=>openPage('balancePage'), 900);
}

// withdraw
function doWithdraw(){
  const v = parseFloat(document.getElementById('withdrawAmt').value);
  const msg = document.getElementById('withdrawMsg');
  if(!v || v <= 0){
    msg.innerText = 'Enter a valid amount.';
    return;
  }
  if(v > state.balance){
    msg.innerText = 'Insufficient balance.';
    return;
  }
  state.balance -= v;
  state.history.push({type:'Withdrawal', amount: v, when: Date.now(), meta: null});
  saveState();
  msg.innerText = `Withdrew ₹${v}.`;
  setTimeout(()=>openPage('balancePage'), 900);
}

// cardless
function sendCardless(){
  const mobile = document.getElementById('cardlessMobile').value.trim();
  const msg = document.getElementById('cardlessMsg');
  if(!mobile || mobile.length < 8){
    msg.innerText = 'Enter valid mobile number.';
    return;
  }
  // simulate sending a code
  const code = Math.floor(100000 + Math.random()*900000);
  state.history.push({type:'Cardless Code Sent', amount:0, when:Date.now(), meta:mobile});
  saveState();
  msg.innerText = `Code sent to ${mobile}. (demo code ${code})`;
}

// loan repayment
function payLoan(){
  const v = parseFloat(document.getElementById('loanAmt').value);
  const msg = document.getElementById('loanMsg');
  if(!v || v <= 0){
    msg.innerText = 'Enter valid amount.';
    return;
  }
  if(v > state.balance){
    msg.innerText = 'Insufficient balance to repay.';
    return;
  }
  state.balance -= v;
  state.history.push({type:'Loan Repayment', amount: v, when: Date.now(), meta: null});
  saveState();
  msg.innerText = `Paid ₹${v} towards loan.`;
  setTimeout(()=>openPage('balancePage'), 900);
}

// activate card
function activateCard(){
  const num = document.getElementById('cardNumber').value.trim();
  const msg = document.getElementById('activateMsg');
  if(!num || num.length < 8){
    msg.innerText = 'Enter a valid card number.';
    return;
  }
  state.history.push({type:'Card Activated', amount:0, when: Date.now(), meta: num});
  saveState();
  msg.innerText = `Card ${num.slice(-4)} activated (demo).`;
}

// dealer services
function dealerService(){
  const id = document.getElementById('dealerId').value.trim();
  const msg = document.getElementById('dealerMsg');
  if(!id){ msg.innerText = 'Enter dealer ID.'; return; }
  state.history.push({type:'Dealer Check', amount:0, when:Date.now(), meta: id});
  saveState();
  msg.innerText = `Dealer ${id}: Eligible for service (demo).`;
}

// money transfer
function doTransfer(){
  const to = document.getElementById('toAccount').value.trim();
  const amt = parseFloat(document.getElementById('transferAmt').value);
  const msg = document.getElementById('transferMsg');
  if(!to){ msg.innerText = 'Enter recipient account/phone.'; return; }
  if(!amt || amt <= 0){ msg.innerText = 'Enter valid amount.'; return; }
  if(amt > state.balance){ msg.innerText = 'Insufficient balance.'; return; }
  state.balance -= amt;
  state.history.push({type:'Transfer', amount: amt, when: Date.now(), meta: to});
  saveState();
  msg.innerText = `Transferred ₹${amt} to ${to}.`;
  setTimeout(()=>openPage('balancePage'), 900);
}

// history
function clearHistory(){
  if(!confirm('Clear history?')) return;
  state.history = [];
  saveState();
  updateUI();
}

// logout
function logout(){
  showScreen('pinPage');
  document.getElementById('pinInput').value = '';
}

// reset app (clear storage)
function resetApp(){
  if(!confirm('Reset demo app and clear data?')) return;
  localStorage.removeItem('atm_state_v1');
  state.balance = 5000;
  state.history = [];
  saveState();
  location.reload();
}

// initial load
loadState();
