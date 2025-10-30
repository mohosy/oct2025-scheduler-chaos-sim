const canvas = document.getElementById("timeline");
const ctx = canvas.getContext("2d");

const ui = {
  jobCount: document.getElementById("jobCount"),
  jobCountValue: document.getElementById("jobCountValue"),
  policy: document.getElementById("policy"),
  chaos: document.getElementById("chaos"),
  chaosValue: document.getElementById("chaosValue"),
  stats: document.getElementById("stats"),
};

let jobs = [];

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function makeJobs() {
  const n = Number(ui.jobCount.value);
  jobs = Array.from({ length: n }, (_, i) => ({
    id: i,
    burst: Math.floor(rand(2, 12)),
    remain: 0,
    arrival: Math.floor(rand(0, 45)),
    priority: Math.floor(rand(1, 10)),
    color: `hsl(${(i * 31) % 360}, 70%, 58%)`,
  }));
  jobs.forEach((j) => {
    j.remain = j.burst;
  });
}

function cloneJobs() {
  return jobs.map((j) => ({ ...j }));
}

function pickJob(queue, policy) {
  if (!queue.length) return null;
  if (policy === "sjf") {
    queue.sort((a, b) => a.remain - b.remain || a.arrival - b.arrival);
    return queue.shift();
  }
  if (policy === "priority") {
    queue.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
    return queue.shift();
  }
  return queue.shift();
}

function simulate() {
  const policy = ui.policy.value;
  const chaosRate = Number(ui.chaos.value) / 100;
  const data = cloneJobs();

  let time = 0;
  let completed = 0;
  const timeline = [];
  const queue = [];
  const quantum = 2;
  let waitSum = 0;

  while (completed < data.length && time < 800) {
    for (const job of data) {
      if (job.arrival === time) queue.push(job);
    }

    if (!queue.length) {
      timeline.push({ idle: true });
      time += 1;
      continue;
    }

    let job = pickJob(queue, policy);
    if (!job) {
      timeline.push({ idle: true });
      time += 1;
      continue;
    }

    const slice = policy === "rr" ? Math.min(quantum, job.remain) : 1;

    for (let t = 0; t < slice; t++) {
      const chaosHit = Math.random() < chaosRate;
      timeline.push({
        idle: false,
        id: job.id,
        color: chaosHit ? "#ff5b6e" : job.color,
        chaos: chaosHit,
      });

      time += 1;
      if (!chaosHit) {
        job.remain -= 1;
      }

      for (const other of data) {
        if (other.arrival === time) queue.push(other);
      }

      if (job.remain <= 0) break;
    }

    if (job.remain <= 0) {
      completed += 1;
      const turnaround = time - job.arrival;
      waitSum += turnaround - job.burst;
    } else {
      queue.push(job);
    }
  }

  return {
    timeline,
    avgWait: waitSum / data.length,
    completed,
    makespan: time,
  };
}

function draw(result) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#081019";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cols = 95;
  const cellW = canvas.width / cols;
  const rows = Math.ceil(result.timeline.length / cols);
  const cellH = Math.min(20, (canvas.height - 30) / Math.max(rows, 1));

  for (let i = 0; i < result.timeline.length; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = c * cellW;
    const y = 12 + r * cellH;
    const slot = result.timeline[i];

    if (slot.idle) {
      ctx.fillStyle = "rgba(130, 155, 180, 0.18)";
    } else {
      ctx.fillStyle = slot.color;
    }

    ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
  }

  ctx.fillStyle = "#9fc1d9";
  ctx.font = "12px monospace";
  ctx.fillText(`Timeline slots: ${result.timeline.length}`, 12, canvas.height - 8);
}

function run() {
  const result = simulate();
  draw(result);
  ui.stats.textContent = `policy=${ui.policy.value.toUpperCase()} | completed=${result.completed}/${jobs.length} | avg wait=${result.avgWait.toFixed(2)} | makespan=${result.makespan}`;
}

document.getElementById("regen").addEventListener("click", () => {
  makeJobs();
  ui.stats.textContent = `Generated ${jobs.length} jobs.`;
});

document.getElementById("run").addEventListener("click", run);

ui.jobCount.addEventListener("input", () => {
  ui.jobCountValue.textContent = ui.jobCount.value;
});
ui.chaos.addEventListener("input", () => {
  ui.chaosValue.textContent = `${ui.chaos.value}%`;
});

ui.jobCountValue.textContent = ui.jobCount.value;
ui.chaosValue.textContent = `${ui.chaos.value}%`;
makeJobs();
run();
