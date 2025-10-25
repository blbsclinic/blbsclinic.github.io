const form = document.getElementById('visit-form');
const tableBody = document.querySelector('#records-table tbody');
const reportDiv = document.getElementById('report');
const chartCanvas = document.getElementById('chart');

let visits = JSON.parse(localStorage.getItem('visits')) || [];
let chart;

// 自动设为今天日期
document.getElementById('visit-date').value = new Date().toISOString().split('T')[0];

// ===== 新增/更新纪录 =====
let editIndex = null;
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const visitData = {
    patientId: document.getElementById('patient-id').value.trim(),
    doctor: document.getElementById('doctor').value,
    visitType: document.getElementById('visit-type').value,
    serviceType: document.getElementById('service-type').value,
    date: document.getElementById('visit-date').value
  };

  if (editIndex !== null) {
    visits[editIndex] = visitData;
    editIndex = null;
    alert('✅ 纪录已更新');
  } else {
    visits.push(visitData);
    alert('✅ 纪录已新增');
  }

  localStorage.setItem('visits', JSON.stringify(visits));
  form.reset();
  document.getElementById('visit-date').value = new Date().toISOString().split('T')[0];
  renderTable();
});

// ===== 显示纪录表 =====
function renderTable() {
  tableBody.innerHTML = '';
  visits.forEach((v, i) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${v.patientId}</td>
      <td>${v.doctor}</td>
      <td>${v.visitType}</td>
      <td>${v.serviceType}</td>
      <td>${v.date}</td>
      <td>
        <button onclick="editRecord(${i})">✏️</button>
        <button onclick="deleteRecord(${i})">🗑️</button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}
renderTable();

// ===== 编辑 / 删除 =====
window.editRecord = (i) => {
  const v = visits[i];
  document.getElementById('patient-id').value = v.patientId;
  document.getElementById('doctor').value = v.doctor;
  document.getElementById('visit-type').value = v.visitType;
  document.getElementById('service-type').value = v.serviceType;
  document.getElementById('visit-date').value = v.date;
  editIndex = i;
};

window.deleteRecord = (i) => {
  if (confirm('确定要删除这条纪录吗？')) {
    visits.splice(i, 1);
    localStorage.setItem('visits', JSON.stringify(visits));
    renderTable();
  }
};

// ===== 生成月统计 =====
document.getElementById('generate-report').addEventListener('click', () => {
  if (visits.length === 0) {
    reportDiv.innerHTML = '<p>目前没有资料。</p>';
    return;
  }

  const monthlyStats = {};
  visits.forEach(v => {
    const month = v.date.slice(0, 7); // yyyy-mm
    if (!monthlyStats[month]) {
      monthlyStats[month] = {
        total: 0,
        doctor: { '张医师': 0, '梁医师': 0 },
        visitType: { '初诊': 0, '复诊': 0 },
        serviceType: { '看病': 0, '拿药': 0 }
      };
    }
    monthlyStats[month].total++;
    monthlyStats[month].doctor[v.doctor]++;
    monthlyStats[month].visitType[v.visitType]++;
    monthlyStats[month].serviceType[v.serviceType]++;
  });

  // 显示文字报告
  let html = '';
  for (const [month, data] of Object.entries(monthlyStats)) {
    html += `<h3>${month}</h3>`;
    html += `<p>总看诊次数：${data.total}</p>`;
    html += `<p>张医师：${data.doctor['张医师']} | 梁医师：${data.doctor['梁医师']}</p>`;
    html += `<p>初诊：${data.visitType['初诊']} | 复诊：${data.visitType['复诊']}</p>`;
    html += `<p>看病：${data.serviceType['看病']} | 拿药：${data.serviceType['拿药']}</p>`;
    html += `<hr>`;
  }
  reportDiv.innerHTML = html;

  // 图表统计
  const months = Object.keys(monthlyStats);
  const totals = months.map(m => monthlyStats[m].total);

  if (chart) chart.destroy();
  chart = new Chart(chartCanvas, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [{
        label: '每月看诊次数',
        data: totals,
        backgroundColor: '#2d89ef'
      }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true } }
    }
  });
});

// ===== 导出 CSV =====
document.getElementById('export-csv').addEventListener('click', () => {
  if (visits.length === 0) {
    alert('没有资料可导出。');
    return;
  }

  const header = "病人编号,医师,初/复诊,类别,日期\n";
  const rows = visits.map(v =>
    `${v.patientId},${v.doctor},${v.visitType},${v.serviceType},${v.date}`
  ).join("\n");

  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = '门诊统计.csv';
  link.click();
});
