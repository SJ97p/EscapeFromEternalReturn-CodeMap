// 기획 지도: 탐험에서 다음 탐험까지를 여섯 단계로 나눈 데이터와 화면. 담당은 구현 기준이다.
// flows는 단계 안에서, links는 단계 사이에서 오가는 값이다.
const planMap = {
  groups: [
    { id: "round", title: "한 번의 탐험", stages: ["explore", "combat", "loot", "escape"] },
    { id: "before", title: "살아 돌아와서", stages: ["store", "craft"] },
  ],
  base: [
    { id: "frame", title: "씬 전환·화면 패널·데이터 읽기", does: "씬마다 같은 순서로 떠나고 들어오게 하고, 화면을 ID로 열고 닫으며, 아이템 데이터와 저장 데이터를 읽습니다", path: "Core/SceneFlow, Core/Panels, DataManagement", owner: "mine", by: "직접", codeNode: "scene-ui-lifecycle" },
  ],
  stages: [
    {
      id: "explore",
      number: 1,
      title: "탐험",
      fun: "지역을 옮겨 다니며 상자와 싸울 상대를 찾습니다.",
      caseId: "zone-culling",
      media: "zoneCulling",
      parts: [
        { id: "move", title: "이동", does: "클릭한 곳으로 걸어갑니다", path: "Player/Body", owner: "team", by: "팀원" },
        { id: "region", title: "현재 지역", does: "발밑의 땅으로 지금 있는 지역을 알고, 바뀔 때만 알립니다", path: "Exploration/Zones", owner: "mine", by: "직접", caseId: "zone-culling", codeNode: "PlayerRegionTracker" },
        { id: "zone", title: "구역 켜기", does: "지금 지역과 바로 옆 지역만 깨워 둡니다", path: "Exploration/Zones", owner: "mine", by: "직접", caseId: "zone-culling", codeNode: "ZoneController", codeNodes: ["zone-culling", "ActiveRegionSelector", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "Zone"] },
        { id: "spawn", title: "몬스터와 상자 배치", does: "지역마다 정한 비율로 몬스터를 놓고, 정한 자리에 상자를 놓습니다", path: "Exploration/Spawning", owner: "mine", by: "직접", caseId: "zone-culling", codeNode: "MonsterSpawner" },
        { id: "sight", title: "안개·지붕", does: "주변만 보이게 하고, 건물에 들어가면 지붕을 숨깁니다", path: "Exploration/Vision", owner: "team", by: "팀원" },
        { id: "hyperloop", title: "하이퍼루프", does: "고른 지역으로 옮겨 줍니다", path: "Exploration/Hyperloop", owner: "team", by: "팀원" },
      ],
      flows: [
        { from: "move", to: "region", value: "플레이어 위치" },
        { from: "hyperloop", to: "move", value: "도착할 곳" },
        { from: "region", to: "zone", value: "바뀐 지역" },
        { from: "zone", to: "spawn", value: "처음 깨어난 구역" },
        { from: "move", to: "sight", value: "플레이어 위치" },
      ],
      links: [{ to: "combat", value: "마주친 몬스터" }, { to: "loot", value: "찾은 상자" }, { to: "escape", value: "지금 있는 지역" }],
    },
    {
      id: "combat",
      number: 2,
      title: "전투",
      fun: "기본 공격과 QWER 스킬로 몬스터를 잡고, 보스는 체력이 줄수록 다르게 공격합니다.",
      parts: [
        { id: "input", title: "입력과 상태", does: "클릭과 QWER을 명령으로 바꾸고, 지금 상태와 스킬에 따라 함께 할 수 있는 행동을 정합니다", path: "Player/Input, Player/States", owner: "team", by: "팀원" },
        { id: "skill", title: "스킬·기본 공격", does: "범위를 보여 주고 피해와 둔화·기절·밀치기를 줍니다", path: "Player/Skills", owner: "team", by: "팀원" },
        { id: "stat", title: "능력치·버프", does: "장비로 공격력·방어력·이동 속도·체력을 바꾸고, 버프로 방어력을 올리거나 이동을 늦춥니다", path: "Player/Stats", owner: "team", by: "팀원" },
        { id: "monster", title: "몬스터", does: "쫓고 때리고 돌아가며, 새벽에는 더 사나운 모습으로 바뀝니다", path: "Monsters/Core, Monsters/BehaviorTree", owner: "team", by: "팀원" },
        { id: "boss", title: "보스", does: "체력 구간마다 다른 공격을 고릅니다", path: "Monsters/Boss", owner: "team", by: "팀원" },
      ],
      flows: [
        { from: "input", to: "skill", value: "스킬 번호, 방향, 대상" },
        { from: "stat", to: "skill", value: "공격력" },
        { from: "skill", to: "monster", value: "피해, 둔화, 기절, 밀치기" },
        { from: "skill", to: "boss", value: "피해" },
        { from: "monster", to: "stat", value: "입은 피해" },
      ],
      links: [{ to: "loot", value: "잡은 자리에 남는 상자" }],
    },
    {
      id: "loot",
      number: 3,
      title: "파밍",
      fun: "상자를 열어, 좁은 인벤토리에 무엇을 챙기고 무엇을 버릴지 고릅니다.",
      caseId: "item-container",
      parts: [
        { id: "table", title: "상자 내용물", does: "상자에 정한 종류의 전리품 표에서 아이템과 수량을 확률로 뽑습니다", path: "Items/Loot", owner: "mine", by: "직접", caseId: "item-container", codeNode: "LootContainer", codeNodes: ["LootTableSO"] },
        { id: "move", title: "아이템 이동 규칙", does: "칸과 창의 종류를 확인해 옮기고 합치고 맞바꿉니다", path: "Items/Containers", owner: "mine", by: "직접", caseId: "item-container", codeNode: "UIItemMoveManager", codeNodes: ["item-container-transaction"] },
        { id: "inventory", title: "인벤토리", does: "들고 나갈 아이템을 칸에 담습니다", path: "Items/Inventory", owner: "mine", by: "직접", caseId: "item-container", codeNode: "InventoryContainerAdapter" },
        { id: "equipment", title: "장비창", does: "부위에 맞는 장비만 끼게 합니다", path: "Items/Equipment", owner: "mine", by: "직접", caseId: "item-container", codeNode: "EquipmentAdapter" },
      ],
      flows: [
        { from: "table", to: "move", value: "꺼낼 아이템" },
        { from: "move", to: "inventory", value: "옮긴 아이템" },
        { from: "move", to: "equipment", value: "낄 장비" },
        { from: "equipment", to: "move", value: "벗은 장비" },
      ],
      links: [{ to: "combat", value: "낀 장비의 능력치" }, { to: "escape", value: "인벤토리와 장비창에 든 전리품" }],
    },
    {
      id: "escape",
      number: 4,
      title: "금지구역·탈출",
      fun: "시간이 갈수록 금지구역이 늘어, 더 챙길지 지금 나갈지 고르게 합니다.",
      parts: [
        { id: "time", title: "낮·밤·새벽", does: "시간 단계를 넘기고 바뀐 것을 알립니다", path: "Core/WorldTime", owner: "team", by: "팀원" },
        { id: "rule", title: "금지구역", does: "단계마다 한 곳씩 금지구역을 늘리고, 탈출할 수 있는 지역을 정합니다", path: "Exploration/Zones", owner: "both", by: "규칙은 팀원, 한 클래스로 모은 것은 직접", codeNode: "zone-state-api", codeNodes: ["RegionRestrictions", "ZoneState"] },
        { id: "countdown", title: "버틸 시간", does: "금지구역에 머무는 동안 남은 시간을 줄입니다", path: "Exploration/Zones", owner: "team", by: "팀원" },
        { id: "map", title: "지도 표시", does: "금지구역을 붉게 칠합니다", path: "UI/Map", owner: "team", by: "팀원" },
        { id: "exit", title: "탈출", does: "탈출할 수 있는 지역의 하이퍼루프에서 나가는 창을 엽니다", path: "Exploration/Hyperloop", owner: "team", by: "팀원" },
      ],
      flows: [
        { from: "time", to: "rule", value: "바뀐 단계" },
        { from: "rule", to: "countdown", value: "금지구역" },
        { from: "rule", to: "map", value: "금지구역" },
        { from: "rule", to: "exit", value: "탈출할 수 있는 지역" },
      ],
      links: [{ to: "store", value: "탈출하면 지닌 그대로, 죽으면 비워서" }],
    },
    {
      id: "store",
      number: 5,
      title: "보관",
      fun: "살아서 들고 나온 전리품은 내 것이 되고, 죽으면 들고 간 것을 모두 잃습니다.",
      caseId: "item-container",
      media: "itemContainer",
      parts: [
        { id: "result", title: "탐험의 끝", does: "로비에 들어오고 떠날 때 저장하고, 죽으면 그 자리에서 지닌 것을 비워 저장합니다", path: "Scenes/Controllers", owner: "mine", by: "직접", codeNode: "InGameSceneController" },
        { id: "slots", title: "저장공간", does: "인벤토리·장비창·창고의 칸과 수량을 기억합니다", path: "Items/Storage", owner: "mine", by: "직접", caseId: "item-container", codeNode: "Storage" },
        { id: "warehouse", title: "창고 화면", does: "가져온 전리품을 보여 주고 정리하게 합니다", path: "Items/Warehouse", owner: "mine", by: "직접", caseId: "item-container", codeNode: "StorageContainerAdapter" },
        { id: "save", title: "저장", does: "채워진 칸만 저장 파일에 남기고 같은 자리로 되살립니다", path: "Items/Saves, DataManagement/Saves", owner: "mine", by: "직접", caseId: "item-container", codeNode: "storage-persistence" },
      ],
      flows: [
        { from: "result", to: "slots", value: "비울 소지품" },
        { from: "result", to: "save", value: "저장할 때" },
        { from: "slots", to: "warehouse", value: "창고의 아이템" },
        { from: "warehouse", to: "slots", value: "옮긴 아이템" },
        { from: "slots", to: "save", value: "아이템, 수량, 자리" },
      ],
      links: [{ to: "craft", value: "창고와 인벤토리의 재료" }],
    },
    {
      id: "craft",
      number: 6,
      title: "제작",
      fun: "만들고 싶은 장비를 고르면 모자란 재료가 보여, 다음 탐험에서 챙길 것이 정해집니다.",
      caseId: "crafting-tree",
      media: "craftingTree",
      parts: [
        { id: "target", title: "목표 고르기", does: "만들 장비를 찾아 고릅니다", path: "Crafting/Workbench", owner: "mine", by: "직접", caseId: "crafting-tree", codeNode: "CraftingWorkbenchUI" },
        { id: "recipe", title: "레시피", does: "장비마다 필요한 재료 두 가지를 압니다", path: "Crafting/Recipes", owner: "mine", by: "직접", caseId: "crafting-tree", codeNode: "CraftRecipeDatabase" },
        { id: "tree", title: "제작 트리", does: "가장 아래 재료까지 펼치고 가진 수량을 붙입니다", path: "Crafting/Tree", owner: "mine", by: "직접", caseId: "crafting-tree", codeNode: "CraftTreeBuilder", codeNodes: ["recursive-crafting-tree"] },
        { id: "process", title: "만들기", does: "재료를 쓰고 결과를 넣으며, 실패하면 처음으로 되돌립니다", path: "Crafting/Process", owner: "mine", by: "직접", caseId: "crafting-tree", codeNode: "CraftingService" },
      ],
      flows: [
        { from: "target", to: "tree", value: "고른 장비" },
        { from: "recipe", to: "tree", value: "재료 관계" },
        { from: "tree", to: "process", value: "만들 장비, 필요한 재료" },
      ],
      links: [{ to: "explore", value: "플레이어가 다음에 구하기로 한 재료" }, { to: "store", value: "쓴 재료, 만든 장비" }],
    },
  ],
  crossings: [
    { from: "craft", to: "explore", value: "모자란 재료를 보고 플레이어가 다음 탐험의 목표를 정함" },
    { from: "craft", to: "combat", value: "만든 장비를 끼면 그 능력치로 다시 싸움" },
    { from: "explore", to: "escape", value: "지금 있는 지역 (금지구역이면 버틸 시간이 줄어듦)" },
    { from: "escape", to: "store", value: "탈출하면 지닌 것을 저장하고, 죽으면 비운 뒤 저장함" },
  ],
};

const ownerLabel = { mine: "직접 구현", both: "직접 + 팀원", team: "팀원 구현" };
const planState = { stage: null, part: null, onlyMine: false, showBase: false };

// 예전 지도의 주소를 새 단계로 잇는다.
const legacyMapNodes = {
  zone: "explore/zone", zoneApi: "explore/zone", spawn: "explore/spawn", sight: "explore/sight",
  character: "combat/skill", monster: "combat/monster", lootTable: "loot/table", itemMove: "loot/move",
  restrictedZone: "escape/rule", restricted: "escape", hyperloop: "escape/exit", storage: "store/slots", save: "store/save",
  craftTree: "craft/tree", crafting: "craft/process",
};
function planStage(id) {
  return planMap.stages.find((stage) => stage.id === id) || null;
}

function stageLabel(stage) {
  return `${stage.number} ${stage.title}`;
}

function stagesOfCase(caseId) {
  return planMap.stages.filter((stage) => stage.caseId === caseId);
}

function stageHash() {
  return `#stage=${[planState.stage, planState.part].filter(Boolean).join("/")}`;
}

function homeHash() {
  return planState.onlyMine ? "#map=mine" : "#cases";
}

// 이 코드가 기획 지도의 어느 칸을 만드는지 찾는다. codeNode·codeNodes로 적은 칸이 먼저고, 없으면 폴더가 가장 깊게 맞는 칸이다.
function planPlacesOf(nodeId) {
  const places = [
    ...planMap.stages.flatMap((stage) => stage.parts.map((part) => ({ stage, part }))),
    ...planMap.stages.flatMap((stage) => (stage.extras || []).filter((part) => part.codeNode).map((part) => ({ stage, part }))),
    ...planMap.base.map((part) => ({ stage: null, part })),
  ];
  const written = places.filter(({ part }) => part.codeNode === nodeId || (part.codeNodes || []).includes(nodeId));
  if (written.length) return written;
  const file = nodes[nodeId] && nodes[nodeId].code && nodes[nodeId].code[0] ? nodes[nodeId].code[0].path : "";
  const depth = ({ part }) => Math.max(0, ...((part.path || "").match(/[A-Za-z]\w*(?:\/[\w.]+)*/g) || [])
    .filter((folder) => file === folder || file.startsWith(`${folder}/`)).map((folder) => folder.length));
  const deepest = Math.max(0, ...places.map(depth));
  return deepest ? places.filter((place) => depth(place) === deepest) : [];
}

function openStage(id, partId = null, options = {}) {
  const stage = planStage(id);
  if (!stage) return;
  planState.stage = stage.id;
  planState.part = stage.parts.some((part) => part.id === partId) ? partId : null;
  lastPlace = { kind: "stage", id: stage.id };
  setAppView("stage", options);
}

function mediaButton(item) {
  const media = mediaOf(item);
  const label = media.video ? "영상 재생" : "화면 크게 보기";
  return `<button type="button" class="case-hero-media${media.video ? "" : " is-still"}" aria-label="${label}: ${escapeHtml(item.caption)}">
      <img src="${escapeHtml(media.poster)}" alt="">
      <span class="play-badge" aria-hidden="true">${media.video ? "▶ 재생" : "크게 보기"}</span>
      <span class="case-hero-caption">${escapeHtml(item.caption)}</span>
    </button>`;
}

function putMedia(holder, item) {
  holder.innerHTML = mediaButton(item);
  holder.querySelector("button").addEventListener("click", () => openMedia(item));
}

const planLegend = `
  <div class="map-legend">
    <span><i class="is-mine"></i>${ownerLabel.mine}</span>
    <span><i class="is-both"></i>${ownerLabel.both}</span>
    <span><i></i>${ownerLabel.team}</span>
  </div>`;

function planCard(stage) {
  const shown = stage.parts.filter((part) => !planState.onlyMine || part.owner !== "team");
  const hasMine = stage.parts.some((part) => part.owner !== "team");
  const chips = shown.length
    ? `<ul>${shown.map((part) => `<li class="map-chip is-${part.owner}">${escapeHtml(part.title)}</li>`).join("")}</ul>`
    : `<p class="plan-only">구현은 팀원이 했습니다.</p>`;
  return `
    <article class="plan-card${hasMine ? " is-mine" : ""}">
      <p class="case-number">${stage.number}</p>
      <h4><button type="button" data-stage="${stage.id}">${escapeHtml(stage.title)}</button></h4>
      <p>${escapeHtml(stage.fun)}</p>
      ${chips}
      ${stage.caseId ? `<button type="button" class="text-link-button" data-plan-case="${stage.caseId}">파트 글 읽기 →</button>` : ""}
    </article>`;
}

function renderPlanHome() {
  const root = document.getElementById("plan-map");
  const base = planMap.base[0];
  root.innerHTML = `
    <div class="plan-bar">
      <div>
        <p class="plan-lead">전체 플레이 흐름과 요구사항은 팀장으로서 정리했고, 색은 구현 담당입니다.</p>
        ${planLegend}
      </div>
      <div class="map-modes" role="group" aria-label="보기 선택">
        <button type="button" data-plan-mine="" aria-pressed="${!planState.onlyMine}" class="${planState.onlyMine ? "" : "is-active"}">전체</button>
        <button type="button" data-plan-mine="1" aria-pressed="${planState.onlyMine}" class="${planState.onlyMine ? "is-active" : ""}">직접 만든 것만</button>
      </div>
    </div>
    ${planMap.groups.map((group) => `
      <section class="plan-group is-${group.id}">
        <h3>${escapeHtml(group.title)}</h3>
        <div class="plan-row">${group.stages.map((id) => planCard(planStage(id))).join("")}</div>
      </section>`).join("")}
    <section class="plan-crossings">
      <h3>단계를 건너 이어지는 것</h3>
      <ul>${planMap.crossings.map((item) => `<li><span>${escapeHtml(stageLabel(planStage(item.from)))} → ${escapeHtml(stageLabel(planStage(item.to)))}</span>${escapeHtml(item.value)}</li>`).join("")}</ul>
    </section>
    <div class="map-base" id="plan-base">
      <span>모든 단계의 기반</span>
      <button type="button" class="map-chip is-${base.owner}" data-plan-base aria-expanded="${planState.showBase}">${escapeHtml(base.title)}</button>
    </div>
    ${planState.showBase ? partDetail(base, null) : ""}`;

  root.querySelectorAll("[data-stage]").forEach((button) => button.addEventListener("click", () => openStage(button.dataset.stage)));
  root.querySelectorAll("[data-plan-case]").forEach((button) => button.addEventListener("click", () => selectCase(button.dataset.planCase)));
  root.querySelectorAll("[data-plan-mine]").forEach((button) => button.addEventListener("click", () => {
    planState.onlyMine = Boolean(button.dataset.planMine);
    writeHash(homeHash());
    renderPlanHome();
  }));
  root.querySelector("[data-plan-base]").addEventListener("click", () => {
    planState.showBase = !planState.showBase;
    renderPlanHome();
  });
}

function partDetail(part, stage) {
  const name = (id) => stage.parts.find((item) => item.id === id).title;
  const incoming = stage ? stage.flows.filter((flow) => flow.to === part.id).map((flow) => `${flow.value} ← ${name(flow.from)}`) : [];
  const outgoing = stage ? stage.flows.filter((flow) => flow.from === part.id).map((flow) => `${flow.value} → ${name(flow.to)}`) : [];
  const row = (label, list) => (list.length ? `<dt>${label}</dt><dd>${list.map(escapeHtml).join("<br>")}</dd>` : "");
  const actions = [
    part.caseId ? `<button type="button" class="case-cta" data-plan-case="${part.caseId}">이 파트 읽기 · 기획부터 결과까지</button>` : "",
    part.codeNode && nodes[part.codeNode] ? `<button type="button" class="case-open" data-plan-code="${part.codeNode}">구조와 코드 보기</button>` : "",
  ].join("");
  return `
    <article class="map-detail is-${part.owner}">
      <h3>${escapeHtml(part.title)} <small>${ownerLabel[part.owner]}</small></h3>
      <dl>
        <dt>하는 일</dt><dd>${escapeHtml(part.does)}</dd>
        <dt>구현</dt><dd>${escapeHtml(part.by)}</dd>
        ${row("받는 값", incoming)}${row("넘기는 값", outgoing)}
        <dt>폴더</dt><dd><code>${escapeHtml(part.path)}</code></dd>
      </dl>
      ${actions ? `<div class="map-actions">${actions}</div>` : ""}
    </article>`;
}

function stageGraph(stage) {
  const narrow = window.matchMedia("(max-width: 860px)").matches;
  const boxes = stage.parts.map((part) => `  ${part.id}["${part.title}"]:::${part.owner}`);
  const lines = stage.flows.map((flow) => `  ${flow.from} -->|"${flow.value}"| ${flow.to}`);
  return [
    `flowchart ${narrow ? "TB" : "LR"}`, ...boxes, ...lines,
    "  classDef mine fill:#DF5D4B,color:#fff,stroke:#DF5D4B",
    "  classDef both fill:#fff,color:#333,stroke:#DF5D4B,stroke-width:2px,stroke-dasharray:5 3",
    "  classDef team fill:#fff,color:#333,stroke:#999",
  ].join("\n");
}

async function renderStage() {
  const stage = planStage(planState.stage);
  const root = els.stageView;
  const index = planMap.stages.indexOf(stage);
  const previous = planMap.stages[index - 1];
  const next = planMap.stages[index + 1];
  const group = planMap.groups.find((item) => item.stages.includes(stage.id));
  const title = (id) => stage.parts.find((part) => part.id === id).title;
  const incoming = planMap.stages.flatMap((from) => from.links.filter((link) => link.to === stage.id).map((link) => ({ id: from.id, value: link.value })));
  const linkRow = (id, arrow, value) => `<li><button type="button" class="map-chip" data-stage="${id}">${arrow} ${escapeHtml(stageLabel(planStage(id)))}</button><span>${escapeHtml(value)}</span></li>`;
  const part = stage.parts.find((item) => item.id === planState.part);
  const story = stage.caseId ? getCase(stage.caseId) : null;

  root.innerHTML = `
    <div class="plan-nav">
      <nav class="map-crumb" aria-label="위치"><button type="button" data-plan-home>기획 지도</button><span aria-hidden="true">›</span><span>${escapeHtml(stageLabel(stage))}</span></nav>
      <div class="plan-steps">
        ${previous ? `<button type="button" class="case-open" data-stage="${previous.id}">← ${escapeHtml(stageLabel(previous))}</button>` : ""}
        ${next ? `<button type="button" class="case-open" data-stage="${next.id}">${escapeHtml(stageLabel(next))} →</button>` : ""}
      </div>
    </div>
    <header class="stage-head${stage.media ? "" : " is-text-only"}">
      <div>
        <p class="case-number">${escapeHtml(group.title)} · ${stage.number}단계</p>
        <h2>${escapeHtml(stage.title)}</h2>
        <p>${escapeHtml(stage.fun)}</p>
        ${story ? `<button type="button" class="case-cta" data-plan-case="${story.id}">파트 글 읽기 · ${escapeHtml(story.step)}</button>` : ""}
      </div>
      ${stage.media ? `<div data-stage-media="${stage.media}"></div>` : ""}
    </header>
    <section class="stage-flow">
      <h3>구성과 오가는 값</h3>
      <div class="stage-graph" aria-hidden="true"></div>
      <details class="map-chain"><summary>오가는 값을 글로 보기</summary>
        <ul>${stage.flows.map((flow) => `<li><strong>${escapeHtml(title(flow.from))} → ${escapeHtml(title(flow.to))}</strong><span>${escapeHtml(flow.value)}</span></li>`).join("")}</ul>
      </details>
    </section>
    <section class="stage-parts">
      <h3>구성 요소</h3>
      <div class="map-nodes">${stage.parts.map((item) => `
        <button type="button" class="map-node is-${item.owner}${item === part ? " is-open" : ""}" data-part="${item.id}" aria-expanded="${item === part}">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.does)}</span>
          <small>${ownerLabel[item.owner]}</small>
        </button>`).join("")}</div>
      <div id="stage-part">${part ? partDetail(part, stage) : ""}</div>
      ${stage.extras ? `<div class="map-base"><span>그 밖의 구성</span>${stage.extras.map((item) => (item.codeNode
        ? `<button type="button" class="map-chip is-${item.owner}" data-plan-code="${item.codeNode}">${escapeHtml(item.title)}</button>`
        : `<span class="map-chip is-${item.owner}">${escapeHtml(item.title)}</span>`)).join("")}</div>` : ""}
      ${planLegend}
    </section>
    ${incoming.length + stage.links.length ? `<section class="stage-links">
      <h3>다른 단계와 이어지는 값</h3>
      <ul>${incoming.map((item) => linkRow(item.id, "←", item.value)).join("")}${stage.links.map((item) => linkRow(item.to, "→", item.value)).join("")}</ul>
    </section>` : ""}
    ${stage.moreMedia ? `<section class="stage-more"><h3>실행 화면</h3><div>${stage.moreMedia.map((key) => `<div data-stage-media="${key}"></div>`).join("")}</div></section>` : ""}`;

  root.querySelector("[data-plan-home]").addEventListener("click", () => setAppView("cases"));
  root.querySelectorAll("[data-stage]").forEach((button) => button.addEventListener("click", () => openStage(button.dataset.stage)));
  root.querySelectorAll("[data-stage-media]").forEach((holder) => putMedia(holder, evidence[holder.dataset.stageMedia]));
  root.querySelectorAll("[data-part]").forEach((button) => button.addEventListener("click", () => {
    planState.part = planState.part === button.dataset.part ? null : button.dataset.part;
    writeHash(stageHash());
    const open = stage.parts.find((item) => item.id === planState.part);
    root.querySelectorAll("[data-part]").forEach((item) => {
      item.classList.toggle("is-open", item.dataset.part === planState.part);
      item.setAttribute("aria-expanded", String(item.dataset.part === planState.part));
    });
    document.getElementById("stage-part").innerHTML = open ? partDetail(open, stage) : "";
  }));
  root.onclick = (event) => {
    const button = event.target.closest("[data-plan-case], [data-plan-code]");
    if (!button) return;
    if (button.dataset.planCase) selectCase(button.dataset.planCase);
    else {
      setAppView("code", { resetNode: false, updateHash: false });
      selectNode(button.dataset.planCode, { preserveScroll: false });
    }
  };

  const box = root.querySelector(".stage-graph");
  try {
    const { svg } = await mermaid.render(`stage-graph-${stage.id}`, stageGraph(stage));
    if (box.isConnected) {
      box.innerHTML = svg;
      box.querySelectorAll("g.node").forEach((shape) => {
        const id = (shape.id.match(/flowchart-(.+)-\d+$/) || [])[1];
        const card = root.querySelector(`[data-part="${id}"]`);
        if (!card) return;
        shape.addEventListener("click", () => {
          if (planState.part !== id) card.click();
          card.scrollIntoView({ block: "center" });
        });
      });
    }
  } catch (error) {
    box.hidden = true;
    root.querySelector(".map-chain").open = true;
  }
}

// 지도 주소(#stage, #systems, #map)를 연다. 지도 주소가 아니면 false.
function openPlanHash(hash) {
  const stageMatch = hash.match(/^#stage=([^/]+)(?:\/(.+))?$/);
  if (stageMatch && planStage(stageMatch[1])) {
    openStage(stageMatch[1], stageMatch[2], { updateHash: false });
    return true;
  }
  const mapMatch = hash.match(/^#map=([^/]+)(?:\/(.+))?$/);
  if (hash !== "#systems" && !mapMatch) return false;
  const [, first, second] = mapMatch || [];
  const target = legacyMapNodes[second] || (planStage(first) ? first : null);
  if (target) {
    const [stageId, partId] = target.split("/");
    openStage(stageId, partId, { updateHash: false });
    history.replaceState(null, "", stageHash());
    return true;
  }
  planState.onlyMine = first === "mine";
  planState.showBase = first === "base";
  setAppView("cases", { updateHash: false });
  document.getElementById(first === "base" ? "plan-base" : "plan-map").scrollIntoView();
  return true;
}
