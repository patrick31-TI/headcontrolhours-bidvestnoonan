let employees = JSON.parse(localStorage.getItem('employees')) || [];
let logs = JSON.parse(localStorage.getItem('logs')) || [];
let loggedUser = null; 

const META_SEMANAL_FIXA = 44;

function formatToHHMM(decimal) {
  const isNeg = decimal < 0;
  const abs = Math.abs(decimal);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return `${isNeg ? '-' : ''}${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

document.addEventListener("DOMContentLoaded", () => {
  const tabs = ['dashboard', 'funcionarios', 'resumo'];
  tabs.forEach(tab => {
    const btn = document.getElementById('btn-' + tab);
    if(btn) btn.addEventListener('click', () => switchTab(tab));
  });

  const mSel = document.getElementById('filter-month');
  const ySel = document.getElementById('filter-year');
  if(mSel && ySel) {
    const months = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    mSel.innerHTML = "";
    months.forEach((m, i) => mSel.innerHTML += `<option value="${i}">${m}</option>`);
    
    ySel.innerHTML = "";
    for(let y = 2025; y <= 2028; y++) ySel.innerHTML += `<option value="${y}">${y}</option>`;
    
    mSel.value = new Date().getMonth();
    ySel.value = new Date().getFullYear();

    [mSel, ySel, document.getElementById('filter-week')].forEach(el => {
      if(el) el.addEventListener('change', calculateSummary);
    });
  }

  // CADASTRO EXTERNO
  const executeRegisterBtn = document.getElementById('btn-execute-register');
  if(executeRegisterBtn) {
    executeRegisterBtn.addEventListener('click', () => {
      const staff = document.getElementById('reg-staff').value.trim();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;

      if(!staff || !name || !email || !password) return alert('Preencha todos os campos!');
      if(employees.some(e => e.staff === staff)) return alert('Este Staff Number já existe.');

      employees.push({ staff, name, email, password });
      localStorage.setItem('employees', JSON.stringify(employees));

      alert('Cadastro efetuado com sucesso!');
      document.getElementById('reg-staff').value = '';
      document.getElementById('reg-name').value = '';
      document.getElementById('reg-email').value = '';
      document.getElementById('reg-password').value = '';
      document.getElementById('register-screen').style.display = 'none';
      document.getElementById('login-screen').style.display = 'flex';
      refreshAllData();
    });
  }

  // CADASTRO INTERNO
  document.getElementById('form-internal-add-employee').addEventListener('submit', (e) => {
    e.preventDefault();
    const staff = document.getElementById('internal-staff').value.trim();
    const name = document.getElementById('internal-name').value.trim();
    const email = document.getElementById('internal-email').value.trim();
    const password = document.getElementById('internal-password').value;

    if(employees.some(em => em.staff === staff)) return alert('Erro: Esse Staff Number já está cadastrado!');

    employees.push({ staff, name, email, password });
    localStorage.setItem('employees', JSON.stringify(employees));
    
    document.getElementById('form-internal-add-employee').reset();
    alert(`Funcionário ${name} cadastrado com sucesso!`);
    refreshAllData();
  });

  // FORMULÁRIO LANÇAR HORAS
  document.getElementById('form-add-hours').addEventListener('submit', (e) => {
    e.preventDefault();
    const staff = document.getElementById('log-staff-select').value;
    const date = document.getElementById('log-date').value;
    const timeIn = document.getElementById('log-time-in').value;
    const timeOut = document.getElementById('log-time-out').value;

    if(!staff) return alert('Por favor, cadastre e selecione um colaborador primeiro.');

    const [hIn, mIn] = timeIn.split(':').map(Number);
    const [hOut, mOut] = timeOut.split(':').map(Number);

    const decimalIn = hIn + (mIn / 60);
    let decimalOut = hOut + (mOut / 60);

    if (decimalOut < decimalIn) {
      decimalOut += 24;
    }

    let totalHorasTrabalhadas = decimalOut - decimalIn;

    if (totalHorasTrabalhadas <= 0) {
      return alert('Erro: O horário de saída deve ser maior do que o horário de entrada.');
    }

    let infoAlmoco = "Nenhum";
    if (totalHorasTrabalhadas > 7) {
      totalHorasTrabalhadas -= 0.5;
      infoAlmoco = "30 min descontados";
    }

    const logId = "id_" + Date.now() + "_" + Math.floor(Math.random() * 1000);

    logs.push({ id: logId, staff, date, hours: totalHorasTrabalhadas, rawPeriod: `${timeIn} até ${timeOut}`, infoAlmoco });
    localStorage.setItem('logs', JSON.stringify(logs));

    document.getElementById('form-add-hours').reset();
    document.getElementById('log-date').value = new Date().toISOString().split('T')[0];
    
    refreshAllData();
    alert('Horas incluídas com sucesso!');
  });

  document.getElementById('log-date').value = new Date().toISOString().split('T')[0];
  refreshAllData();
});

// SUBMIT DO LOGIN 
document.getElementById('form-login').addEventListener('submit', function(e) {
  e.preventDefault();
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-password').value;

  // 👇 CASO QUEIRA ALTERAR O SEU LOGIN E SENHA ADMIN PARTICULAR MANTENDO AS ASPAS:
  if (user === 'Head_Control' && pass === 'Patrick@31') {
    startSession({ name: 'Administrador', role: 'admin', staff: 'admin' });
  } else {
    const found = employees.find(e => e.staff === user && e.password === pass);
    if (found) {
      startSession({ ...found, role: 'user' });
    } else {
      alert('Credenciais incorretas ou usuário inexistente.');
    }
  }
});

function startSession(user) {
  loggedUser = user;
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('register-screen').style.display = 'none';
  document.getElementById('app-sidebar').style.display = 'flex';
  document.getElementById('app-content').style.display = 'block';
  
  document.getElementById('display-user-name').innerText = user.name;
  document.getElementById('avatar-letters').innerText = user.name.substring(0, 2).toUpperCase();

  const isAdmin = user.role === 'admin';
  document.getElementById('user-role-label').innerText = isAdmin ? 'Diretoria / Admin' : 'Colaborador';
  document.getElementById('btn-dashboard').style.display = isAdmin ? 'block' : 'none';
  document.getElementById('btn-funcionarios').style.display = isAdmin ? 'block' : 'none';

  isAdmin ? switchTab('dashboard') : switchTab('resumo');
  refreshAllData();
}

function logoutState() {
  loggedUser = null;
  document.getElementById('app-sidebar').style.display = 'none';
  document.getElementById('app-content').style.display = 'none';
  document.getElementById('login-user').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('login-screen').style.display = 'flex';
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  
  const targetTab = document.getElementById('tab-' + tabId);
  const targetBtn = document.getElementById('btn-' + tabId);
  if(targetTab) targetTab.classList.add('active');
  if(targetBtn) targetBtn.classList.add('active');

  refreshAllData();
}

function refreshAllData() {
  updateDashboard();
  renderEmployees();
  calculateSummary();
  populateStaffDropdown();
  renderRecentLogs(); 
}

function populateStaffDropdown() {
  const select = document.getElementById('log-staff-select');
  if(!select) return;
  
  const valorSelecionadoAnterior = select.value;
  select.innerHTML = '<option value="">Escolha um funcionário...</option>';
  
  employees.forEach(e => {
    select.innerHTML += `<option value="${e.staff}">${e.staff} - ${e.name}</option>`;
  });
  
  select.value = valorSelecionadoAnterior;
}

function renderRecentLogs() {
  const tbody = document.getElementById('table-recent-logs-body');
  if(!tbody) return;
  tbody.innerHTML = '';

  if(logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:25px;">Nenhum apontamento registrado ainda.</td></tr>`;
    return;
  }

  const invertedLogs = [...logs].reverse();

  invertedLogs.forEach(l => {
    const emp = employees.find(e => e.staff === l.staff);
    const nomeExibicao = emp ? emp.name : 'Desconhecido';
    const periodo = l.rawPeriod || "Manual";
    const idParaDeletar = l.id ? l.id : `legacy_${l.date}_${l.staff}`;

    tbody.innerHTML += `<tr>
      <td>${l.date}</td>
      <td><strong>${l.staff}</strong> (${nomeExibicao})</td>
      <td>${periodo}</td>
      <td>${formatToHHMM(l.hours)} <small style="color:#64748b; display:block;">${l.infoAlmoco || ''}</small></td>
      <td>
        <button onclick="deleteLog('${idParaDeletar}')" style="background:#ef4444; border:none; cursor:pointer; color:white; padding: 6px 12px; border-radius:6px; font-weight:bold; font-size:12px;">❌ Remover</button>
      </td>
    </tr>`;
  });
}

window.deleteLog = (logId) => {
  if(confirm('Tem certeza de que deseja remover este lançamento?')) {
    if(logId.startsWith('legacy_')) {
      const parts = logId.split('_');
      logs = logs.filter(l => !(l.date === parts[1] && l.staff === parts[2]));
    } else {
      logs = logs.filter(l => l.id !== logId);
    }
    localStorage.setItem('logs', JSON.stringify(logs));
    refreshAllData();
  }
};

function calculateSummary() {
  const month = parseInt(document.getElementById('filter-month').value);
  const year = parseInt(document.getElementById('filter-year').value);
  const week = parseInt(document.getElementById('filter-week').value);
  const meta = META_SEMANAL_FIXA;

  const tbody = document.getElementById('table-summary-body');
  if(!tbody) return 0;
  tbody.innerHTML = '';

  let start = (week - 1) * 7 + 1;
  let end = week * 7;
  if(week === 5) end = 31;

  let countExceeded = 0;
  const list = loggedUser && loggedUser.role === 'admin' ? employees : employees.filter(e => e.staff === loggedUser.staff);

  list.forEach(emp => {
    const total = logs.filter(l => {
      const d = new Date(l.date + "T00:00:00");
      return l.staff === emp.staff && d.getMonth() === month && d.getFullYear() === year && d.getDate() >= start && d.getDate() <= end;
    }).reduce((acc, curr) => acc + curr.hours, 0);

    const saldo = total - meta;
    
    let badgeClass = "dentro";
    let statusText = "OK";
    let textStyleColor = "#10b981"; 

    if (total > meta) {
      countExceeded++;
      badgeClass = "excedeu";
      statusText = "Excedeu";
      textStyleColor = "#ef4444"; 
    } else if (total >= 40 && total <= meta) {
      badgeClass = "atencao";
      statusText = "Atenção";
      textStyleColor = "#d97706"; 
    }

    tbody.innerHTML += `<tr>
      <td>${emp.staff}</td>
      <td>${emp.name}</td>
      <td>${meta}:00</td>
      <td>${formatToHHMM(total)}</td>
      <td style="color: ${textStyleColor}; font-weight: bold;">${formatToHHMM(saldo)}</td>
      <td><span class="badge ${badgeClass}">${statusText}</span></td>
    </tr>`;
  });
  return countExceeded;
}

function renderEmployees() {
  const tbody = document.getElementById('table-employees-body');
  if(!tbody) return;
  tbody.innerHTML = '';
  employees.forEach(e => {
    tbody.innerHTML += `<tr><td>${e.staff}</td><td>${e.name}</td><td>${e.email}</td><td><button onclick="deleteEmp('${e.staff}')" style="background:none; border:none; cursor:pointer;">❌</button></td></tr>`;
  });
}

window.deleteEmp = (staff) => {
  if(confirm('Deseja deletar este funcionário?')){
    employees = employees.filter(e => e.staff !== staff);
    logs = logs.filter(l => l.staff !== staff);
    localStorage.setItem('employees', JSON.stringify(employees));
    localStorage.setItem('logs', JSON.stringify(logs));
    refreshAllData();
  }
};

function updateDashboard() {
  const tStaff = document.getElementById('dash-total-staff');
  const tLogs = document.getElementById('dash-total-logs');
  const tExceeded = document.getElementById('dash-exceeded');

  if(tStaff) tStaff.innerText = employees.length;
  if(tLogs) tLogs.innerText = logs.length;
  
  const exceededCount = calculateSummary();
  if(tExceeded) tExceeded.innerText = exceededCount;
}