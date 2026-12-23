const repoBase = "https://github.com/sj97p/EscapeFromEternalReturn-CodeMap/blob/main/";
const sourceBase = "src/Assets/00_Scripts/";
const projectName = "Escape From Eternal Return";

const evidence = {
  sceneLifecycle: { src: "assets/evidence/scene-lifecycle.gif", caption: "타이틀·로비·인게임으로 넘어갈 때 씬마다 같은 순서로 종료·초기화·진입하는 화면" },
  uiRegistry: { src: "assets/evidence/ui-panel-registry.gif", caption: "인벤토리·창고·제작대 패널을 같은 방식으로 열고 닫는 화면" },
  craftingTree: { src: "assets/evidence/crafting-tree.gif", caption: "상위 장비를 고르면 최하위 재료와 보유 수량까지 펼쳐지는 제작 트리" },
  itemContainer: { src: "assets/evidence/item-container-transaction.gif", caption: "아이템을 칸에 담아 저장한 뒤, 씬을 다시 실행해도 같은 칸으로 돌아오는 화면" },
  zoneCulling: { src: "assets/evidence/zone-culling.gif", caption: "지금 있는 지역(초록)과 옆 지역만 켜 두는 지역 지도와, 경계를 넘을 때 지역이 켜지고 꺼지는 실행 화면" },
  zoneCpu: { src: "assets/evidence/zone-cpu-result.png", caption: "전체 Zone을 켠 상태와 비교한 Update CPU (약 4.75ms → 2.75ms)" },
};

// 사이트는 GIF 대신 변환한 MP4와 정지 대표 프레임을 쓴다. 원본 GIF는 README용으로 남긴다.
function mediaOf(item) {
  if (!item.src.endsWith(".gif")) return { poster: item.src, video: null };
  const base = item.src.replace("assets/evidence/", "assets/evidence/media/").replace(/\.gif$/, "");
  return { poster: `${base}.jpg`, video: `${base}.mp4` };
}

function code(path, focus, methods = []) {
  return { path, focus, methods };
}

// 노드의 source(저장소 경로)를 코드 미리보기 목록으로 바꾼다. 함수 버튼은 members의 함수 이름에서 만든다.
function codeOf(source, members = []) {
  if (!source) return [];
  const methods = members.filter((member) => member.sig.includes("(")).map((member) => memberName(member.sig));
  return [code(source.replace(sourceBase, ""), undefined, methods)];
}

// 시스템 노드. decision(고려한 문제와 선택)은 화면의 issue 칸에 들어간다.
function system({ decision, source, ...data }) {
  return { kind: "system", issue: decision, code: codeOf(source), ...data };
}

// 클래스 노드. links는 Mermaid classDiagram 관계 줄을 그대로 받는다.
function cls({ title, annotation, links = [], members = [], decision, source, ...details }) {
  const declaration = [annotation && `<<${annotation}>>`, ...members.map(({ sig }) => sig)].filter(Boolean);
  const classBlock = declaration.length ? [`class ${title} {`, ...declaration, "}"] : [`class ${title}`];
  const graph = ["classDiagram", ...classBlock, ...links].join("\n");
  return { kind: "class", title, intent: "", issue: decision, ...details, members, graph, code: codeOf(source, members) };
}

const nodes = {
  overview: system({
    title: "전체 코드 구조",
    summary:
      "탐험에서 주운 전리품이 보관과 제작을 거쳐 다음 탐험으로 이어지도록, 기능마다 폴더를 나누고 한 방향으로만 참조하게 한 구조입니다.",
    intent:
      "폴더 하나가 기능 하나를 맡습니다. 위쪽 기능은 아래쪽 기능을 알지만, 아래쪽은 위쪽을 모릅니다. 아래에서 위로 알릴 일은 이벤트로 전합니다.",
    decision:
      "창고·상자·장비창·제작대는 모두 같은 아이템을 다룹니다. 화면끼리 직접 부르면 저장공간이 하나 늘 때마다 여러 화면을 함께 고쳐야 합니다. 그래서 아이템 이동, 저장, 지역처럼 여럿이 함께 쓰는 규칙을 한곳씩에 두었습니다.",
    final:
      "Scenes와 UI가 가장 위에 있고, 그 아래로 Exploration, Crafting, Items, Monsters, Player, Combat, Feedback, DataManagement, Core가 차례로 놓입니다. 아래 그림의 칸을 누르면 직접 만든 시스템의 설명과 코드로 이어집니다.",
    next:
      "참조 방향은 폴더와 문서로 정한 약속입니다. 어긴 참조를 컴파일러가 막아 주지는 않습니다.",
    classes: [
      "InGameSceneController",
      "ZoneController",
      "RegionRestrictions",
      "CraftTreeBuilder",
      "CraftingService",
      "UIItemMoveManager",
      "Storage",
      "StorageRepository",
      "GameSceneManager",
      "NewUIManager",
    ],
    evidence: [evidence.sceneLifecycle, evidence.itemContainer, evidence.zoneCpu],
    graph: `flowchart TD
      scene["씬 전환·화면 패널"]
      zone["지역 활성화"]
      restricted["금지구역·탈출할 수 있는 지역"]
      crafting["제작 트리"]
      item["아이템 이동 규칙"]
      persistence["저장·불러오기"]

      scene -->|"탐험 시작"| zone
      zone -->|"현재 지역"| restricted
      zone -->|"구역 안의 상자"| item
      scene -->|"제작대 열기"| crafting
      crafting -->|"쓴 재료, 만든 장비"| item
      item -->|"채워진 칸"| persistence

      click scene call selectNode("scene-ui-lifecycle")
      click zone call selectNode("zone-culling")
      click restricted call selectNode("zone-state-api")
      click crafting call selectNode("recursive-crafting-tree")
      click item call selectNode("item-container-transaction")
      click persistence call selectNode("storage-persistence")`,
  }),

  "scene-ui-lifecycle": system({
    title: "씬 전환·화면 패널",
    summary:
      "타이틀, 로비, 탐험을 오갈 때 늘 같은 순서로 떠나고 들어오며, 화면은 ID 하나로 열고 닫습니다.",
    intent:
      "씬이 늘어도 전환 순서는 같아야 하고, 버튼은 어떤 화면을 여는지만 알면 됩니다. 씬마다 할 일은 그 씬의 컨트롤러가 맡습니다.",
    decision:
      "인벤토리, 장비창, 창고, 상자 창처럼 화면이 많고 씬마다 있는 화면도 다릅니다. 버튼이 화면을 직접 붙잡고 있으면 화면이 하나 늘 때마다 연결할 곳도 함께 늘어납니다.",
    final:
      "GameSceneManager가 지금 씬의 Exit, 새 씬 불러오기, 새 씬의 Initialize와 Enter를 차례로 부릅니다. NewUIManager는 씬이 열릴 때 화면들을 찾아 UIPanelId로 등록하고, 열기·닫기·전환 요청을 해당 화면에 전합니다. 탐험 씬은 죽음을 처리하고, 로비는 들어오고 떠날 때 저장합니다.",
    next:
      "다음 씬에 값을 건네는 자리는 있지만 지금 쓰는 곳은 없습니다. 어떤 화면끼리 함께 열어도 되는지 정한 규칙은 없습니다.",
    classes: ["SceneController", "GameSceneManager", "SceneEnterContext", "InGameSceneController", "LobbySceneController", "NewUIManager", "UIPanel", "UIPanelButton"],
    evidence: [evidence.sceneLifecycle, evidence.uiRegistry],
    graph: `flowchart TD
      request["씬 전환 요청"]
      manager["GameSceneManager"]
      context["SceneEnterContext"]
      controller["SceneController"]
      ingame["InGameSceneController"]
      lobby["LobbySceneController"]
      button["UIPanelButton"]
      ui["NewUIManager"]
      panel["UIPanel"]

      request --> manager
      manager -->|"떠난 씬"| context
      context --> controller
      controller -->|"탐험"| ingame
      controller -->|"로비"| lobby
      button -->|"화면 ID"| ui
      ui -->|"열기·닫기"| panel

      click manager call selectNode("GameSceneManager")
      click context call selectNode("SceneEnterContext")
      click controller call selectNode("SceneController")
      click ingame call selectNode("InGameSceneController")
      click lobby call selectNode("LobbySceneController")
      click ui call selectNode("NewUIManager")
      click panel call selectNode("UIPanel")
      click button call selectNode("UIPanelButton")`,
  }),

  "recursive-crafting-tree": system({
    title: "제작 트리",
    summary:
      "만들고 싶은 장비를 고르면 가장 아래 재료까지 한 번에 펼쳐지고, 재료마다 가진 수량과 필요한 수량이 보입니다.",
    intent:
      "재료 관계를 끝까지 완성한 뒤에 화면을 그립니다. 재료를 찾는 일, 자리를 정하는 일, 그리는 일, 실제로 만드는 일을 서로 나눕니다.",
    decision:
      "장비의 재료가 다시 만들어야 하는 아이템일 수 있어, 재료를 몇 단계까지 따라가야 할지 미리 알 수 없습니다. 찾으면서 그리면 덜 완성된 트리가 화면에 그대로 보입니다.",
    final:
      "CraftTreeBuilder가 레시피를 따라 내려가 트리를 완성합니다. CraftTreeLayout이 재료마다 놓일 자리를 계산하고, CraftTreeRenderer가 그 자리에 그립니다. 만들기는 CraftingService가 맡습니다. 재료를 빼고 결과를 넣는 일이 하나라도 실패하면 인벤토리와 창고를 만들기 전으로 되돌립니다.",
    next:
      "장비를 고를 때마다 트리와 화면 칸을 새로 만듭니다. 만들기에 실패한 이유는 화면에 나오지 않습니다. 잘못 이어진 레시피를 편집 단계에서 찾아 주는 검사도 없습니다.",
    classes: ["CraftTreeBuilder", "CraftTreeNode", "CraftTreeLayout", "CraftTreeRenderer", "CraftingService", "CraftingStorageAdapter"],
    evidence: [evidence.craftingTree],
    graph: `flowchart TD
      db["레시피 목록"]
      builder["CraftTreeBuilder"]
      node["CraftTreeNode"]
      layout["CraftTreeLayout"]
      renderer["CraftTreeRenderer"]
      service["CraftingService"]
      adapter["CraftingStorageAdapter"]
      storage["Storage"]

      db -->|"재료 두 가지"| builder
      builder -->|"완성된 트리"| node
      node --> layout
      layout -->|"재료마다 놓일 자리"| renderer
      node -->|"만들 장비"| service
      service --> adapter
      adapter -->|"인벤토리·창고"| storage

      click builder call selectNode("CraftTreeBuilder")
      click node call selectNode("CraftTreeNode")
      click layout call selectNode("CraftTreeLayout")
      click renderer call selectNode("CraftTreeRenderer")
      click service call selectNode("CraftingService")
      click adapter call selectNode("CraftingStorageAdapter")
      click storage call selectNode("Storage")`,
  }),

  "item-container-transaction": system({
    title: "아이템 이동 규칙",
    summary:
      "상자, 인벤토리, 창고, 장비창 어디에서 어디로 옮기든 같은 규칙으로 확인하고, 도중에 실패하면 원래 칸으로 되돌립니다.",
    intent:
      "칸을 읽고 쓰는 방법은 IItemContainer 하나로 맞췄습니다. 창 종류에 따라 달라지는 합치기와 교환 조건은 UIItemMoveManager가 봅니다. 어디로 보낼지, 어느 칸에 낄 수 있는지는 각각 한 클래스가 정합니다.",
    decision:
      "창마다 크기와 조건이 다릅니다. 장비창은 부위가 맞는 장비 한 개만 받고, 클릭한 아이템이 갈 곳은 지금 열린 창에 따라 달라집니다. 이 조건이 창마다 흩어지면 옮기는 도중 아이템이 늘거나 사라지기 쉽습니다.",
    final:
      "UIItemMoveManager가 IItemContainer를 통해 두 칸을 확인하고 옮기기·합치기·맞바꾸기를 합니다. 클릭했을 때의 목적지는 QuickMoveDestinationPolicy가, 장비 부위는 EquipmentSlotRule이 정합니다. 장비를 끼고 벗을 때의 능력치는 EquipmentStatApplier가 반영합니다. 상자를 열면 LootAutoPickup이 같은 규칙으로 한 칸씩 인벤토리에 옮깁니다. 씬이 바뀌어 창이 사라지면 그 창의 저장공간도 등록에서 빠져, 없는 곳으로 옮겨지지 않습니다.",
    next:
      "클릭으로 옮길 때는 장비창을 빼면 빈칸만 찾습니다. 같은 아이템이 덜 찬 칸이 있어도 먼저 합치지 않습니다. 옮기기 전후의 전체 수량을 자동으로 비교하는 검사는 없습니다.",
    classes: [
      "UIItemMoveManager",
      "QuickMoveDestinationPolicy",
      "EquipmentSlotRule",
      "EquipmentStatApplier",
      "LootAutoPickup",
      "IItemContainer",
      "InventoryContainerAdapter",
      "StorageContainerAdapter",
      "TargetInventoryContainerAdapter",
      "EquipmentAdapter",
      "Storage",
      "StorageSlot",
    ],
    evidence: [evidence.itemContainer],
    graph: `flowchart TD
      input["클릭·드래그"]
      pickup["LootAutoPickup"]
      move["UIItemMoveManager"]
      policy["QuickMoveDestinationPolicy"]
      rule["EquipmentSlotRule"]
      iface["IItemContainer"]
      inv["InventoryContainerAdapter"]
      storageAdapter["StorageContainerAdapter"]
      loot["TargetInventoryContainerAdapter"]
      equip["EquipmentAdapter"]
      stat["EquipmentStatApplier"]
      storage["Storage"]

      input --> move
      pickup --> move
      move -->|"어디로 보낼까"| policy
      move -->|"낄 수 있을까"| rule
      move -->|"칸 확인·기록"| iface
      iface --> inv
      iface --> storageAdapter
      iface --> loot
      iface --> equip
      equip -->|"끼고 벗은 장비"| stat
      inv --> storage
      storageAdapter --> storage
      loot --> storage
      equip --> storage

      click pickup call selectNode("LootAutoPickup")
      click move call selectNode("UIItemMoveManager")
      click policy call selectNode("QuickMoveDestinationPolicy")
      click rule call selectNode("EquipmentSlotRule")
      click iface call selectNode("IItemContainer")
      click inv call selectNode("InventoryContainerAdapter")
      click storageAdapter call selectNode("StorageContainerAdapter")
      click loot call selectNode("TargetInventoryContainerAdapter")
      click equip call selectNode("EquipmentAdapter")
      click stat call selectNode("EquipmentStatApplier")
      click storage call selectNode("Storage")`,
  }),

  "storage-persistence": system({
    title: "저장·불러오기",
    summary:
      "살아서 가져온 전리품을 정리한 자리 그대로 저장하고, 게임을 다시 켜면 같은 칸으로 되살립니다.",
    intent:
      "게임 중에는 다루기 쉬운 칸 배열을 쓰고, 저장할 때만 표의 행으로 바꿉니다. 레시피처럼 바뀌지 않는 데이터와 플레이어가 가진 아이템은 따로 둡니다.",
    decision:
      "칸 배열은 화면과 이동에 편하지만, 저장 파일에는 어느 저장 슬롯의 어느 공간에 무엇이 몇 개, 어느 자리에 있는지가 필요합니다. 두 모양을 하나로 묶으면 화면을 고칠 때 저장 형식까지 흔들립니다.",
    final:
      "로비에 들어올 때와 떠날 때 저장합니다. 탐험에서 죽으면 그 순간 InGameSceneController가 인벤토리와 장비를 비우고 바로 저장합니다. Storage가 채워진 칸만 StorageData로 내보내고, StorageRepository가 SQLite에 넣습니다. 불러올 때는 저장 슬롯 번호로 찾아 인벤토리·창고·장비창에 나눠 채웁니다.",
    next:
      "저장 데이터는 슬롯 번호로 나뉘지만 게임은 0번 슬롯만 불러옵니다. 저장은 기존 행을 지운 뒤 다시 넣는 방식이고 둘을 하나로 묶지 않아, 그 사이에 게임이 꺼지면 저장이 비거나 일부만 남을 수 있습니다. 칸 수를 줄이면 범위를 벗어난 자리의 아이템은 불러오지 않습니다.",
    classes: ["InGameSceneController", "LobbySceneController", "Storage", "StorageSlot", "StorageData", "StorageRepository", "StorageItem", "DBLoader", "GameRepositories"],
    evidence: [evidence.itemContainer],
    graph: `flowchart TD
      ingame["InGameSceneController"]
      lobby["LobbySceneController"]
      manager["저장공간 관리 (NewStorageManager)"]
      runtime["Storage"]
      dto["StorageData"]
      save["저장 관리 (SaveManager)"]
      repo["StorageRepository"]
      row["StorageItem"]
      db["DBLoader"]

      ingame -->|"죽으면 비우기"| manager
      ingame -->|"죽는 순간 저장"| save
      lobby -->|"들어오고 떠날 때 저장"| save
      manager --> runtime
      runtime -->|"채워진 칸만"| dto
      dto --> save
      save --> repo
      repo -->|"표의 한 행"| row
      repo -->|"연결 요청"| db

      click ingame call selectNode("InGameSceneController")
      click lobby call selectNode("LobbySceneController")
      click runtime call selectNode("Storage")
      click dto call selectNode("StorageData")
      click repo call selectNode("StorageRepository")
      click row call selectNode("StorageItem")
      click db call selectNode("DBLoader")`,
  }),

  "zone-culling": system({
    title: "지역 활성화",
    summary:
      "플레이어가 있는 지역과 바로 옆 지역만 깨워 두어, 넓은 맵을 끊김 없이 돌아다니게 합니다.",
    intent:
      "화면에 그리지 않는 것에 그치지 않고, 먼 지역의 오브젝트 묶음을 통째로 끕니다. 어느 지역이 이웃인지는 코드가 아니라 데이터로 둡니다.",
    decision:
      "맵이 넓고 몬스터와 상자도 많아, 모든 지역을 켜 두면 보이지 않는 곳의 Update까지 계속 돌아갑니다. 켤 지역을 정하는 일과 실제로 켜고 끄는 일이 한곳에 섞이면, 켜는 범위를 바꿀 때 나머지 코드까지 건드리게 됩니다.",
    final:
      "PlayerRegionTracker가 발밑의 땅으로 현재 지역을 알아내고 바뀔 때만 알립니다. ActiveRegionSelector가 켜 둘 지역을 정하면, ZoneController가 이전과 달라진 Zone만 켜고 끕니다. Zone은 처음 켜질 때 자기 안의 표시점에 몬스터와 상자를 놓습니다. 같은 게임 씬에서 Update CPU는 모든 Zone을 켠 상태의 약 4.75ms에서 약 2.75ms로 줄었습니다.",
    next:
      "이웃 지역은 사람이 RegionGraphSO에 직접 적습니다. 빠뜨린 연결을 찾아 주는 검사는 없습니다.",
    classes: ["PlayerRegionTracker", "ZoneController", "ActiveRegionSelector", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "Zone"],
    evidence: [evidence.zoneCulling, evidence.zoneCpu],
    graph: `flowchart TD
      tracker["PlayerRegionTracker"]
      controller["ZoneController"]
      selector["ActiveRegionSelector"]
      regionGraphNode["RegionGraphSO"]
      next["켜 둘 지역"]
      on["새로 켜는 Zone"]
      off["끄는 Zone"]
      spawn["몬스터·상자 배치"]

      tracker -->|"바뀐 지역"| controller
      controller -->|"현재 지역"| selector
      regionGraphNode -->|"이웃 지역"| selector
      selector --> next
      next -->|"새로 들어온 지역"| on
      next -->|"빠진 지역"| off
      on -->|"처음 켜질 때"| spawn

      click tracker call selectNode("PlayerRegionTracker")
      click controller call selectNode("ZoneController")
      click selector call selectNode("ActiveRegionSelector")
      click regionGraphNode call selectNode("RegionGraph")
      click on call selectNode("Zone")
      click off call selectNode("Zone")`,
  }),

  "zone-state-api": system({
    title: "금지구역·탈출할 수 있는 지역",
    owner: "both",
    summary:
      "시간이 지날수록 머물 수 없는 지역이 늘어, 더 챙길지 지금 나갈지 고르게 합니다. 어느 지역이 금지구역이고 어디서 탈출할 수 있는지는 RegionRestrictions 한 곳이 답합니다.",
    intent:
      "금지구역과 탈출할 수 있는 지역의 목록은 RegionRestrictions 하나만 가집니다. 버틸 시간, 지역 음성, 하이퍼루프는 필요할 때마다 묻고, 지도는 바뀌었다는 알림을 받아 색을 바꿉니다.",
    decision:
      "금지구역 하나에 남은 시간, 소리, 지도, 탈출이 모두 걸려 있습니다. 기능마다 목록을 따로 가지면 지도에는 붉은데 시간은 줄지 않는 식으로 서로 어긋날 수 있습니다.",
    final:
      "탐험 씬이 열리면 InGameSceneController가 RegionRestrictions를 만들고, 떠날 때 거둡니다. 만들 때 탈출할 수 있는 지역 다섯 곳을 무작위로 뽑습니다. 낮·밤·새벽이 바뀔 때마다 금지구역을 한 곳씩 늘리고 OnZoneStateChanged로 지도에 알립니다. 버틸 시간과 지역 음성은 금지구역인지 묻고, 하이퍼루프는 탈출할 수 있는지 묻습니다. 연구소는 두 목록에서 모두 빠집니다.",
    next:
      "곧 금지될 지역을 미리 알리는 경고 상태는 이름과 지도 색만 있고, 실제로 알리는 코드는 없습니다. 탈출할 수 있는 지역도 금지구역으로 뽑힐 수 있습니다.",
    classes: ["RegionRestrictions", "ZoneState", "InGameSceneController", "PlayerRegionTracker"],
    evidence: [],
    graph: `flowchart TD
      time["낮·밤·새벽 (TimeManager)"]
      scene["InGameSceneController"]
      rules["RegionRestrictions"]
      countdown["버틸 시간"]
      voice["지역 음성"]
      hyperloop["하이퍼루프"]
      map["지도 표시"]

      time -->|"단계가 바뀜"| rules
      scene -->|"만들고 거둠"| rules
      rules -->|"금지구역인지 답함"| countdown
      rules -->|"금지구역인지 답함"| voice
      rules -->|"탈출할 수 있는지 답함"| hyperloop
      rules -->|"늘어난 금지구역을 알림"| map

      click scene call selectNode("InGameSceneController")
      click rules call selectNode("RegionRestrictions")`,
  }),
};

Object.assign(nodes, {
  SceneController: cls({
    title: "SceneController",
    summary: "모든 씬이 같은 순서로 준비하고, 들어오고, 떠나게 하는 공통 바탕입니다.",
    source: "src/Assets/00_Scripts/Core/SceneFlow/SceneController.cs",
    classes: ["GameSceneManager", "SceneEnterContext", "InGameSceneController", "LobbySceneController"],
    annotation: "abstract",
    intent: "씬마다 할 일은 다르지만 부르는 순서는 같습니다. 씬은 필요한 시점의 함수만 채우면 됩니다.",
    links: ["SceneController --> SceneEnterContext", "SceneController <|-- InGameSceneController", "SceneController <|-- LobbySceneController"],
    members: [
      { sig: "+GameScene SceneType", desc: "이 컨트롤러가 맡은 씬이 무엇인지 알려 줍니다." },
      { sig: "+BGMType BGM", desc: "씬의 배경음악 종류입니다. 따로 정하지 않으면 타이틀 음악입니다." },
      { sig: "+Initialize(context)", desc: "떠나온 씬의 정보를 받아 씬을 준비합니다." },
      { sig: "+Enter()", desc: "준비가 끝난 뒤 씬을 시작합니다." },
      { sig: "+Exit()", desc: "다음 씬을 불러오기 전에 마무리합니다." },
    ],
  }),
  GameSceneManager: cls({
    title: "GameSceneManager",
    summary: "씬을 옮길 때 떠나기, 불러오기, 들어오기를 정해진 순서로 진행합니다.",
    source: "src/Assets/00_Scripts/Core/SceneFlow/GameSceneManager.cs",
    classes: ["SceneController", "SceneEnterContext"],
    intent: "지금 씬의 마무리가 끝난 뒤 새 씬을 불러오고, 새 씬의 준비와 시작을 차례로 부릅니다. 전환 중에 들어온 요청은 받지 않습니다.",
    links: ["GameSceneManager --> SceneEnterContext", "GameSceneManager --> SceneController"],
    members: [
      { sig: "+GameScene CurrentScene", desc: "지금 있는 씬입니다." },
      { sig: "+bool IsChangingScene", desc: "전환 중인지 알려 줍니다. 전환이 겹치지 않게 막는 데 씁니다." },
      { sig: "-SceneController currentSceneController", desc: "지금 씬의 준비·시작·마무리를 맡은 컨트롤러입니다." },
      { sig: "+ChangeScene(nextScene, payload)", desc: "옮길 씬과 전달할 값을 받아 전환을 시작합니다." },
      { sig: "-ChangeSceneRoutine(nextScene, payload) IEnumerator", desc: "지금 씬의 마무리부터 새 씬의 시작까지 순서대로 진행합니다." },
    ],
  }),
  SceneEnterContext: cls({
    title: "SceneEnterContext",
    summary: "씬을 옮길 때 다음 씬에 건네는 쪽지입니다. 어디서 왔는지와 전달할 값을 담습니다.",
    source: "src/Assets/00_Scripts/Core/SceneFlow/SceneEnterContext.cs",
    classes: ["GameSceneManager", "SceneController"],
    links: ["GameSceneManager --> SceneEnterContext"],
    members: [
      { sig: "+GameScene PreviousScene", desc: "방금 떠난 씬입니다." },
      { sig: "+object Payload", desc: "함께 전달할 값입니다. 지금 값을 실어 보내는 곳은 없습니다." },
      { sig: "+TryGetPayload(payload) bool", desc: "전달된 값이 기대한 형식일 때만 꺼내 줍니다." },
    ],
  }),
  InGameSceneController: cls({
    title: "InGameSceneController",
    summary: "탐험의 시작과 죽음을 맡습니다. 살아서 나가면 전리품이 남고, 죽으면 지닌 것이 그 자리에서 사라집니다.",
    source: "src/Assets/00_Scripts/Scenes/Controllers/InGameSceneController.cs",
    classes: ["SceneController", "GameSceneManager", "RegionRestrictions", "Storage", "LobbySceneController", "storage-persistence"],
    intent: "플레이어 코드는 죽었다는 사실만 알립니다. 아이템을 비우고 저장하는 일은 탐험 씬이 합니다. 그래서 플레이어는 저장공간을 몰라도 됩니다.",
    decision: "죽은 뒤 로비로 돌아가기까지 3초가 걸립니다. 로비에서 아이템을 비우면, 그 사이에 게임을 꺼서 잃을 아이템을 지킬 수 있습니다.",
    final: "죽음 알림을 받는 순간 인벤토리와 장비창을 비우고 바로 저장합니다. 창고는 그대로 둡니다. 이미 탈출해 로비로 넘어가는 중이면 살아서 나간 것으로 보고 비우지 않습니다. 탐험을 시작할 때는 이번 탐험의 금지구역 상태를 만들고, 장비창과 인벤토리를 저장공간에 연결합니다.",
    next: "탐험 중에 창을 닫으면 따로 저장하지 않아, 다시 켜면 마지막으로 저장한 상태로 돌아갑니다. 탐험 씬의 LoadLobby와 QuitGame은 지금 상태를 먼저 저장합니다.",
    links: ["InGameSceneController --|> SceneController", "InGameSceneController --> RegionRestrictions"],
    members: [
      { sig: "-RegionRestrictions regions", desc: "이번 탐험의 금지구역과 탈출할 수 있는 지역입니다." },
      { sig: "-List~Region~ excludeRegions", desc: "금지구역도, 탈출할 수 있는 지역도 되지 않을 곳입니다. 연구소가 들어 있습니다." },
      { sig: "-int restrictedCountPerCycle", desc: "시간 단계마다 늘릴 금지구역 수입니다." },
      { sig: "-int escapeableRegionsCount", desc: "탈출할 수 있는 지역의 수입니다." },
      { sig: "-HandlePlayerDead()", desc: "죽는 순간 인벤토리와 장비를 비우고 저장합니다. 이미 씬을 옮기는 중이면 아무것도 하지 않습니다." },
      { sig: "+Enter()", desc: "저장공간이 준비되기를 기다렸다가 장비창과 인벤토리를 연결합니다. 두 번 불려도 한 번만 합니다." },
      { sig: "-InitUI()", desc: "장비창과 인벤토리 화면을 저장공간에 연결합니다." },
      { sig: "+LoadLobby()", desc: "저장한 뒤 로비로 넘어갑니다." },
    ],
  }),
  LobbySceneController: cls({
    title: "LobbySceneController",
    summary: "로비에 들어올 때와 떠날 때 저장해, 가져온 전리품과 정리한 상태를 남깁니다.",
    source: "src/Assets/00_Scripts/Scenes/Controllers/LobbySceneController.cs",
    classes: ["SceneController", "InGameSceneController", "Storage", "storage-persistence"],
    intent: "저장하는 때를 씬의 시작과 끝에 맞춥니다. 창고를 정리하는 동안 따로 저장 버튼을 누르지 않아도 됩니다.",
    links: ["LobbySceneController --|> SceneController"],
    members: [
      { sig: "+Enter()", desc: "저장공간을 기다렸다가 화면을 채우고 저장하는 일을 시작합니다. 두 번 불려도 한 번만 합니다." },
      { sig: "-WaitAndInitUI() IEnumerator", desc: "저장공간이 준비되면 화면을 연결하고, 지금 상태를 저장합니다." },
      { sig: "+Exit()", desc: "로비를 떠나기 전에 정리한 상태를 저장합니다." },
      { sig: "-OnWantsToQuit() bool", desc: "로비에서 게임을 끄려 하면 잠시 멈추고, 저장한 뒤 끕니다." },
    ],
  }),
  NewUIManager: cls({
    title: "NewUIManager",
    summary: "화면을 ID로 등록해 두고, 요청이 오면 열고 닫습니다.",
    source: "src/Assets/00_Scripts/Core/Panels/NewUIManager.cs",
    classes: ["UIPanel", "UIPanelButton"],
    intent: "부르는 쪽은 화면의 ID만 압니다. 화면이 하나라도 열려 있는지도 알려 주어, 뒤쪽 맵이 함께 클릭되지 않게 막는 데 쓸 수 있습니다.",
    links: ["NewUIManager --> UIPanel"],
    members: [
      { sig: "-Dictionary~UIPanelId, UIPanel~ panelMap", desc: "ID로 찾을 수 있게 모아 둔, 지금 씬의 화면들입니다." },
      { sig: "-HashSet~UIPanel~ openedPanels", desc: "지금 열려 있는 화면들입니다." },
      { sig: "-RebuildPanelMap()", desc: "씬이 열릴 때 화면들을 찾아 ID로 다시 등록합니다." },
      { sig: "+Open(id)", desc: "그 ID의 화면을 엽니다. 상자처럼 보여 줄 데이터를 함께 넘길 수도 있습니다." },
      { sig: "+Close(id)", desc: "그 ID의 화면을 닫습니다." },
      { sig: "+Toggle(id)", desc: "열려 있으면 닫고, 닫혀 있으면 엽니다." },
      { sig: "+Get(id) T", desc: "그 ID의 화면을 원하는 형식으로 찾아 줍니다." },
      { sig: "+bool IsWorldInputBlocked", desc: "열림으로 등록된 화면이 하나라도 있으면 참입니다." },
    ],
  }),
  UIPanel: cls({
    title: "UIPanel",
    summary: "인벤토리, 장비창, 창고, 상자 창이 함께 쓰는 화면의 바탕입니다.",
    source: "src/Assets/00_Scripts/Core/Panels/UIPanel.cs",
    classes: ["NewUIManager", "UIPanelButton"],
    intent: "화면마다 ID가 하나씩 있고, 열기·닫기·새로 그리기를 부르는 방법이 같습니다.",
    links: ["NewUIManager --> UIPanel"],
    members: [
      { sig: "+UIPanelId PanelId", desc: "이 화면을 찾을 때 쓰는 ID입니다." },
      { sig: "+bool IsOpen", desc: "화면이 켜져 있는지 알려 줍니다." },
      { sig: "+Open()", desc: "화면을 켭니다." },
      { sig: "+Close()", desc: "화면을 끕니다." },
      { sig: "+Toggle()", desc: "켜져 있으면 끄고, 꺼져 있으면 켭니다." },
      { sig: "+RefreshAll()", desc: "바뀐 내용을 다시 그립니다. 그리는 방법은 화면마다 채웁니다." },
    ],
  }),
  UIPanelButton: cls({
    title: "UIPanelButton",
    summary: "버튼을 누르면 정해 둔 화면을 열거나 닫습니다.",
    source: "src/Assets/00_Scripts/Core/Panels/UIPanelButton.cs",
    classes: ["NewUIManager", "UIPanel"],
    links: ["UIPanelButton --> NewUIManager"],
    members: [
      { sig: "-Button button", desc: "클릭을 받을 버튼입니다." },
      { sig: "-UIPanelId targetPanelId", desc: "열고 닫을 화면의 ID입니다." },
      { sig: "-UIActionType actionType", desc: "눌렀을 때 열지, 닫을지, 번갈아 할지 정합니다." },
      { sig: "-OnClick()", desc: "정해 둔 동작과 화면 ID를 NewUIManager에 전합니다." },
    ],
  }),
  CraftTreeBuilder: cls({
    title: "CraftTreeBuilder",
    summary: "고른 장비에서 가장 아래 재료까지 따라 내려가 제작 트리를 완성합니다.",
    source: "src/Assets/00_Scripts/Crafting/Tree/CraftTreeBuilder.cs",
    classes: ["CraftRecipeDatabase", "CraftTreeNode", "CraftTreeLayout", "CraftTreeRenderer", "CraftingService"],
    intent: "아이템의 레시피를 찾아 재료 두 가지를 붙이고, 재료마다 같은 일을 되풀이합니다. 한 번에 여러 개가 나오는 레시피는 필요한 수량을 채울 만큼만 되풀이하도록 재료 수량을 정합니다. 지나온 길에 같은 아이템이 또 나오면 멈춰서, 레시피가 돌고 돌아도 끝납니다.",
    links: ["CraftTreeBuilder --> CraftTreeNode", "CraftTreeBuilder --> CraftRecipeDatabase"],
    members: [
      { sig: "-CraftRecipeDatabase recipeDatabase", desc: "아이템 ID로 레시피를 찾는 목록입니다." },
      { sig: "+CraftTreeBuilder(recipeDatabase)", desc: "사용할 레시피 목록을 받습니다." },
      { sig: "+BuildTree(rootItemId, needAmount) CraftTreeNode", desc: "고른 장비와 수량으로 트리를 만들어 돌려줍니다. 수량은 따로 정하지 않으면 한 개입니다." },
      { sig: "-BuildNode(itemId, needAmount, visited) CraftTreeNode", desc: "아이템 하나에 재료 두 가지를 붙이고, 그 재료의 재료로 내려갑니다." },
    ],
  }),
  CraftTreeNode: cls({
    title: "CraftTreeNode",
    summary: "제작 트리의 한 칸입니다. 어떤 아이템이 몇 개 필요한지와 그 재료 두 가지를 담습니다.",
    source: "src/Assets/00_Scripts/Crafting/Tree/CraftTreeNode.cs",
    classes: ["CraftTreeBuilder", "CraftTreeLayout", "CraftTreeRenderer"],
    links: ["CraftTreeBuilder --> CraftTreeNode", "CraftTreeRenderer --> CraftTreeNode"],
    members: [
      { sig: "+int ItemId", desc: "이 칸의 아이템 ID입니다." },
      { sig: "+int NeedAmount", desc: "이 아이템이 몇 개 필요한지입니다." },
      { sig: "+int ResultAmount", desc: "필요한 만큼 만들었을 때 실제로 나오는 수량입니다. 레시피가 없으면 0입니다." },
      { sig: "+CraftTreeNode Left", desc: "첫 번째 재료입니다." },
      { sig: "+CraftTreeNode Right", desc: "두 번째 재료입니다." },
      { sig: "+bool IsCraftable", desc: "아래에 재료가 달린 제작 아이템인지 알려 줍니다. 재료를 충분히 가졌는지는 CraftingService.CanCraft가 확인합니다." },
      { sig: "+SetChildren(left, right, resultAmount)", desc: "재료 두 가지를 붙이고, 만들면 나오는 수량을 적습니다." },
    ],
  }),
  CraftTreeLayout: cls({
    title: "CraftTreeLayout",
    summary: "재료가 많은 트리도 칸이 겹치지 않게, 재료마다 화면의 어디에 놓일지 계산합니다.",
    source: "src/Assets/00_Scripts/Crafting/Tree/CraftTreeLayout.cs",
    classes: ["CraftTreeNode", "CraftTreeRenderer"],
    intent: "자리 계산은 화면 오브젝트를 만들지 않고 숫자만 다룹니다. 배치 규칙을 바꿔도 그리는 코드는 그대로입니다.",
    decision: "두 재료에 폭을 똑같이 나누면, 아래 재료가 많은 쪽의 칸들이 좁은 폭에 몰려 겹칩니다.",
    final: "가장 아래 재료의 수를 세어, 많은 쪽에 폭을 더 줍니다. 아래로 갈수록 세로 간격을 줄이되 정해 둔 값보다 좁아지지는 않습니다.",
    next: "전체 폭이 정해져 있어, 재료가 아주 많아지면 칸이 겹칠 수 있습니다.",
    links: ["CraftTreeRenderer --> CraftTreeLayout", "CraftTreeLayout --> CraftTreeNode"],
    members: [
      { sig: "+CraftTreeLayout(rootWidth, topPadding, startVerticalSpacing, verticalSpacingFalloff, minVerticalSpacing)", desc: "전체 폭과 위쪽 여백, 세로 간격 규칙을 받습니다." },
      { sig: "+Calculate(rootNode) IReadOnlyDictionary~CraftTreeNode, Vector2~", desc: "트리 전체의 자리를 한 번에 계산해 돌려줍니다." },
      { sig: "-Place(node, leftBound, rightBound, y, depth, positions)", desc: "주어진 폭의 가운데에 칸을 놓고, 그 폭을 두 재료에 나눠 내려갑니다." },
      { sig: "-GetLeafCount(node) int", desc: "그 아래에 있는 가장 아래 재료의 수를 셉니다." },
      { sig: "-GetVerticalSpacing(depth) float", desc: "깊이에 맞는 세로 간격을 정합니다." },
    ],
  }),
  CraftTreeRenderer: cls({
    title: "CraftTreeRenderer",
    summary: "완성된 제작 트리를 화면에 그리고, 재료마다 가진 수량을 붙입니다.",
    source: "src/Assets/00_Scripts/Crafting/Tree/CraftTreeRenderer.cs",
    classes: ["CraftTreeNode", "CraftTreeLayout", "CraftingService"],
    intent: "레시피도, 자리를 계산하는 방법도 모릅니다. 받은 트리와 자리대로 칸과 연결선만 만듭니다.",
    links: ["CraftTreeRenderer --> CraftTreeNode", "CraftTreeRenderer --> CraftTreeLayout"],
    members: [
      { sig: "-RectTransform rootContainer", desc: "재료 칸이 들어가는 영역입니다." },
      { sig: "-RectTransform lineContainer", desc: "연결선이 들어가는 영역입니다." },
      { sig: "+Render(rootNode, craftingService, onNodeClicked)", desc: "앞서 그린 것을 지우고 새 트리를 그립니다. 칸을 눌렀을 때 할 일도 받습니다." },
      { sig: "-Clear()", desc: "그려 둔 칸과 연결선을 모두 지웁니다." },
      { sig: "-CreateNodeRecursive(node, craftingService, positions) CraftTreeNodeView", desc: "계산된 자리에 칸을 만들고 가진 수량과 필요한 수량을 적은 뒤, 재료로 내려갑니다." },
      { sig: "-CreateBranch(parent, leftChild, rightChild)", desc: "장비와 재료 사이에 선을 긋습니다." },
    ],
  }),
  CraftingService: cls({
    title: "CraftingService",
    summary: "가진 재료로 만들 수 있는지 확인하고, 재료를 써서 장비를 만듭니다. 실패하면 재료가 그대로 남습니다.",
    source: "src/Assets/00_Scripts/Crafting/Process/CraftingService.cs",
    classes: ["CraftTreeNode", "CraftingStorageAdapter", "Storage"],
    intent: "만들기는 고른 장비의 바로 아래 재료 두 가지만 씁니다. 재료를 빼는 일과 결과를 넣는 일은 한 묶음이라, 하나라도 실패하면 처음으로 돌아갑니다.",
    links: ["CraftingService --> CraftingStorageAdapter", "CraftingService --> CraftTreeNode"],
    members: [
      { sig: "-CraftingStorageAdapter storageAdapter", desc: "인벤토리와 창고의 재료를 함께 다루는 통로입니다." },
      { sig: "+CanCraft(rootNode) bool", desc: "바로 아래 재료가 충분한지 확인합니다. 레시피가 없는 아이템은 만들 수 없습니다." },
      { sig: "+TryCraft(rootNode) bool", desc: "재료를 빼고 결과를 넣습니다. 도중에 실패하면 만들기 전으로 되돌립니다." },
      { sig: "+GetRequiredItems(rootNode) Dictionary~int, int~", desc: "필요한 재료를 아이템별로 모읍니다. 두 재료가 같으면 수량을 더합니다." },
      { sig: "+GetMissingItems(rootNode) Dictionary~int, int~", desc: "모자란 재료와 그 수량을 알려 줍니다." },
      { sig: "+GetTotalItemCount(itemId) int", desc: "인벤토리와 창고에 있는 수량을 더해 알려 줍니다." },
    ],
  }),
  CraftingStorageAdapter: cls({
    title: "CraftingStorageAdapter",
    summary: "제작할 때 인벤토리와 창고를 하나의 재료함처럼 쓰게 합니다.",
    source: "src/Assets/00_Scripts/Crafting/Process/CraftingStorageAdapter.cs",
    classes: ["CraftingService", "Storage"],
    intent: "재료는 인벤토리에서 먼저 빼고, 모자란 만큼 창고에서 뺍니다. 결과는 인벤토리에 먼저 넣고, 자리가 없으면 창고에 넣습니다.",
    links: ["CraftingStorageAdapter --> Storage"],
    members: [
      { sig: "-Storage inventory", desc: "먼저 쓰는 저장공간, 인벤토리입니다." },
      { sig: "-Storage storage", desc: "그다음에 쓰는 저장공간, 창고입니다." },
      { sig: "+GetTotalItemCount(itemId) int", desc: "두 곳의 수량을 더합니다." },
      { sig: "+HasItem(itemId, amount) bool", desc: "두 곳을 합쳐 필요한 만큼 있는지 확인합니다." },
      { sig: "+RemoveItem(itemId, amount) bool", desc: "인벤토리부터 빼고, 모자란 만큼 창고에서 뺍니다." },
      { sig: "+AddItem(itemId, amount) bool", desc: "인벤토리에 전부 들어가지 않으면 창고에 넣습니다. 수량을 두 곳에 나눠 넣지는 않습니다." },
      { sig: "+TryChange(change) bool", desc: "두 곳의 칸을 복사해 두고 일을 진행합니다. 실패하면 복사해 둔 대로 되돌립니다." },
    ],
  }),
  IItemContainer: cls({
    title: "IItemContainer",
    summary: "인벤토리, 창고, 상자, 장비창을 같은 방법으로 다루기 위한 약속입니다.",
    source: "src/Assets/00_Scripts/Items/Containers/IItemContainer.cs",
    classes: ["InventoryContainerAdapter", "StorageContainerAdapter", "TargetInventoryContainerAdapter", "EquipmentAdapter", "UIItemMoveManager"],
    annotation: "interface",
    intent: "인벤토리, 창고, 상자, 장비창의 칸을 읽고 적는 방법을 하나로 맞췄습니다. 저장공간이 늘어도 칸을 옮기고 되돌리는 코드는 그대로 쓰고, 그 창만의 합치기·교환 조건은 UIItemMoveManager에 더합니다.",
    links: ["IItemContainer <|.. InventoryContainerAdapter", "IItemContainer <|.. StorageContainerAdapter", "IItemContainer <|.. TargetInventoryContainerAdapter", "IItemContainer <|.. EquipmentAdapter"],
    members: [
      { sig: "+ItemContainerType ContainerType", desc: "인벤토리인지, 창고인지 같은 저장공간의 종류입니다." },
      { sig: "+int Width", desc: "가로 칸 수입니다." },
      { sig: "+int Height", desc: "세로 칸 수입니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "있는 칸인지 확인합니다." },
      { sig: "+IsEmpty(x, y) bool", desc: "빈칸인지 확인합니다." },
      { sig: "+GetItemId(x, y) int", desc: "칸에 든 아이템의 ID를 읽습니다." },
      { sig: "+GetAmount(x, y) int", desc: "칸에 든 아이템의 수량을 읽습니다." },
      { sig: "+SetSlot(x, y, itemId, amount) bool", desc: "칸에 아이템과 수량을 적습니다. 받을 수 없으면 거짓을 돌려줍니다." },
      { sig: "+ClearSlot(x, y) bool", desc: "칸을 비웁니다." },
      { sig: "+CanDrop(payload, toX, toY) bool", desc: "끌고 온 아이템을 그 칸에 놓을 수 있는지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "끌고 온 아이템을 놓습니다." },
      { sig: "+HandleClick(x, y) bool", desc: "칸을 클릭했을 때 할 일을 정합니다." },
      { sig: "+RefreshUI()", desc: "바뀐 칸을 화면에 다시 그립니다." },
    ],
  }),
  UIItemMoveManager: cls({
    title: "UIItemMoveManager",
    summary: "Storage를 쓰는 창 네 개의 클릭 이동, 끌어 놓기, 자동 줍기가 모두 지나는 한곳입니다. 확인하고 옮기며, 도중에 실패하면 되돌립니다.",
    source: "src/Assets/00_Scripts/Items/Containers/UIItemMoveManager.cs",
    classes: ["IItemContainer", "QuickMoveDestinationPolicy", "EquipmentSlotRule", "LootAutoPickup"],
    intent: "두 칸을 확인한 뒤에만 옮깁니다. 한쪽을 적고 다른 쪽을 적지 못하면 먼저 적은 칸을 되돌려, 아이템이 늘거나 사라지지 않게 합니다.",
    links: ["UIItemMoveManager --> IItemContainer", "UIItemMoveManager ..> QuickMoveDestinationPolicy", "UIItemMoveManager ..> EquipmentSlotRule"],
    members: [
      { sig: "-Dictionary~ItemContainerType, IItemContainer~ containers", desc: "종류로 찾을 수 있게 등록해 둔 저장공간들입니다." },
      { sig: "-HashSet~ItemContainerType~ activeUIStates", desc: "지금 열려 있는 창의 종류입니다." },
      { sig: "+RegisterContainer(container)", desc: "저장공간을 종류별로 등록합니다." },
      { sig: "+ReleaseContainer(container)", desc: "씬이 바뀌어 창이 사라질 때 그 창의 저장공간을 등록에서 뺍니다. 새 창이 이미 등록했으면 그대로 둡니다." },
      { sig: "+SetUIActive(type, isActive)", desc: "창이 열리고 닫힌 것을 기록합니다." },
      { sig: "+CanMove(fromType, fromX, fromY, toType, toX, toY) bool", desc: "옮기거나, 합치거나, 맞바꿀 수 있는지 확인합니다. 다른 창끼리 맞바꾸기는 인벤토리와 장비창 사이에서만 됩니다." },
      { sig: "+TryMove(fromType, fromX, fromY, toType, toX, toY) bool", desc: "확인을 통과하면 옮기고 두 화면을 다시 그립니다. 도중에 실패하면 되돌립니다." },
      { sig: "-TryEquipOneFromStack(from, fromX, fromY, equipment, slotX, slotY) bool", desc: "겹쳐 있는 장비는 한 개만 끼우고 나머지는 원래 칸에 남깁니다." },
      { sig: "-TryMerge(from, fromX, fromY, to, toX, toY) bool", desc: "같은 아이템을 한 칸에 담을 수 있는 최대 수량까지 합칩니다." },
      { sig: "+TryAutoMove(fromType, fromX, fromY) bool", desc: "클릭한 아이템을 QuickMoveDestinationPolicy가 고른 곳으로 보냅니다." },
      { sig: "-TryMoveToFirstFittingSlot(fromType, fromX, fromY, toType) bool", desc: "목적지에서 처음으로 맞는 칸을 찾아 옮깁니다." },
      { sig: "+IsUIOpen(type) bool", desc: "그 창이 열려 있는지 알려 줍니다. 인벤토리는 늘 열린 것으로 봅니다." },
    ],
  }),
  QuickMoveDestinationPolicy: cls({
    title: "QuickMoveDestinationPolicy",
    summary: "아이템을 한 번 클릭했을 때, 지금 열린 창에 맞춰 어디로 보낼지 정합니다.",
    source: "src/Assets/00_Scripts/Items/Containers/QuickMoveDestinationPolicy.cs",
    classes: ["UIItemMoveManager", "EquipmentSlotRule"],
    annotation: "static",
    intent: "플레이어가 열어 둔 창이 곧 보내고 싶은 곳이라고 봅니다. 옮기는 방법은 모르고 목적지만 답합니다.",
    decision: "같은 클릭이라도 상자를 뒤질 때와 창고를 정리할 때 가야 할 곳이 다릅니다. 이 순서가 옮기는 코드에 섞이면, 순서만 바꾸려 해도 이동 규칙까지 건드리게 됩니다.",
    final: "상자·창고·장비창에서 클릭하면 인벤토리로 옵니다. 인벤토리에서 소모품을 클릭하면 먼저 사용해 보고, 쓰지 않았거나 다른 아이템이면 상자 창, 창고 순서로 열린 곳을 찾습니다. 둘 다 닫혀 있고 장비창이 열려 있으면, 장비일 때만 장비창으로 보냅니다.",
    next: "보낼 곳이 가득 차도 다음 후보를 찾지 않고 그대로 둡니다.",
    links: ["UIItemMoveManager ..> QuickMoveDestinationPolicy", "QuickMoveDestinationPolicy ..> EquipmentSlotRule"],
    members: [
      { sig: "+TryChoose(from, itemId, isWindowOpen, destination) bool", desc: "출발한 곳, 아이템, 열린 창을 보고 목적지를 고릅니다. 보낼 곳이 없으면 거짓입니다." },
      { sig: "+CanReplaceItemIn(destination) bool", desc: "이미 찬 칸에도 놓을 수 있는지 답합니다. 장비창만 끼고 있던 장비와 맞바꿉니다." },
    ],
  }),
  EquipmentSlotRule: cls({
    title: "EquipmentSlotRule",
    summary: "투구 칸에는 투구만 들어가게, 장비창의 칸마다 받을 부위를 정합니다.",
    source: "src/Assets/00_Scripts/Items/Containers/EquipmentSlotRule.cs",
    classes: ["EquipmentAdapter", "UIItemMoveManager", "QuickMoveDestinationPolicy"],
    annotation: "static",
    intent: "부위와 칸의 짝은 여기서 정합니다. 끌어 놓기도, 클릭도, 장비창도 같은 답을 씁니다.",
    decision: "칸 번호는 저장 파일에 적히는 자리이기도 합니다. 순서가 여러 곳에 적혀 서로 어긋나면, 저장한 장비가 다른 부위로 되살아날 수 있습니다.",
    final: "투구, 액세서리, 갑옷, 무기, 신발 순서로 칸 번호를 정합니다. 아이템의 부위로 맞는 칸을 찾고, 그 칸이 놓으려는 칸과 같을 때만 낄 수 있습니다.",
    next: "순서를 바꾸면 이미 저장된 장비의 자리도 함께 옮겨야 합니다.",
    links: ["EquipmentAdapter ..> EquipmentSlotRule", "UIItemMoveManager ..> EquipmentSlotRule"],
    members: [
      { sig: "-EquipmentSlotType[] slotOrder", desc: "칸 번호 순서대로 적은 부위 목록입니다." },
      { sig: "+IsEquippable(itemId) bool", desc: "장비인지 확인합니다." },
      { sig: "+CanEquip(itemId, slotIndex) bool", desc: "그 칸에 낄 수 있는지 확인합니다." },
      { sig: "+TryFindSlot(itemId, slotIndex) bool", desc: "부위에 맞는 칸 번호를 찾습니다." },
    ],
  }),
  EquipmentStatApplier: cls({
    title: "EquipmentStatApplier",
    summary: "장비를 끼면 강해지고 벗으면 원래대로 돌아오게, 장비의 능력치를 플레이어에게 더하고 뺍니다.",
    source: "src/Assets/00_Scripts/Items/Containers/EquipmentStatApplier.cs",
    classes: ["EquipmentAdapter", "EquipmentSlotRule"],
    intent: "장비창의 칸이 바뀐 것과 능력치가 바뀐 것을 따로 다룹니다. 장비창은 무엇을 벗고 무엇을 꼈는지만 알려 줍니다.",
    decision: "장비를 맞바꿀 때 벗은 장비의 능력치를 빼지 않으면, 바꿔 낄 때마다 계속 강해집니다.",
    final: "벗은 장비의 능력치를 먼저 빼고, 새로 낀 장비의 능력치를 더합니다. 장비창을 처음 준비할 때는 이미 끼고 있던 장비를 한꺼번에 반영합니다.",
    next: "씬에서 플레이어를 태그로 찾습니다. 찾지 못하면 알리지 않고 아무것도 바꾸지 않습니다.",
    links: ["EquipmentAdapter --> EquipmentStatApplier"],
    members: [
      { sig: "+Replace(oldItemId, newItemId)", desc: "벗은 장비만큼 빼고, 낀 장비만큼 더합니다. 없는 쪽은 -1입니다." },
      { sig: "+ApplyAll(equippedItemIds)", desc: "이미 끼고 있는 장비들의 능력치를 한꺼번에 더합니다." },
      { sig: "-FindPlayerStat() PlayerStat", desc: "플레이어의 능력치를 찾습니다." },
      { sig: "-TryGetEquipmentData(itemId, equipment) bool", desc: "아이템이 장비일 때만 능력치 정보를 꺼냅니다." },
    ],
  }),
  LootAutoPickup: cls({
    title: "LootAutoPickup",
    summary: "상자를 열고 잠시 기다리면 아이템이 한 칸씩 인벤토리로 들어옵니다. 창을 닫으면 멈춥니다.",
    source: "src/Assets/00_Scripts/Items/Loot/LootAutoPickup.cs",
    classes: ["UIItemMoveManager", "TargetInventoryContainerAdapter", "Storage"],
    intent: "상자를 연 뒤 시간을 두고 한 칸씩 줍습니다. 어느 상자 칸을 어느 빈자리로 보낼지 여기서 고릅니다. 옮기기는 손으로 옮길 때와 같은 규칙을 씁니다.",
    decision: "줍는 도중 창을 닫거나 다른 상자를 열 수 있습니다. 앞서 하던 줍기가 남아 있으면 닫은 상자에서 아이템이 계속 들어옵니다.",
    final: "1초 뒤부터 0.2초마다 한 칸씩 옮깁니다. 한 번에 그 칸의 묶음 전체나 합칠 수 있는 만큼을 옮깁니다. 추출할 수 있는 아이템만 줍습니다. 새 상자를 열면 하던 줍기를 멈추고 다시 시작하며, 들어갈 자리가 없으면 끝납니다.",
    next: "기다리는 시간은 코드에 적혀 있어, 상자 종류마다 다르게 할 수 없습니다.",
    links: ["LootAutoPickup --> UIItemMoveManager", "LootAutoPickup --> Storage"],
    members: [
      { sig: "+LootAutoPickup(lootWindow, progressImage)", desc: "상자 창과 진행 표시 그림을 받습니다. 상자 창이 꺼지면 줍기도 멈춥니다." },
      { sig: "+Start(lootStorage)", desc: "하던 줍기를 멈추고 이 상자에서 새로 시작합니다." },
      { sig: "+Stop()", desc: "줍기를 멈추고 진행 표시를 비웁니다." },
      { sig: "-PickUpAll(lootStorage) IEnumerator", desc: "정해진 간격으로 한 칸씩, 더 주울 것이 없을 때까지 옮깁니다." },
      { sig: "-TryPickUpNext(lootStorage) bool", desc: "주울 수 있는 아이템이 든 칸을 찾아 인벤토리로 옮깁니다." },
      { sig: "-IsExtractable(slot) bool", desc: "추출할 수 있는 아이템인지 확인합니다." },
      { sig: "-TryFindInventorySlot(fromX, fromY, toX, toY) bool", desc: "인벤토리에서 들어갈 칸을 찾습니다." },
    ],
  }),
  InventoryContainerAdapter: cls({
    title: "InventoryContainerAdapter",
    summary: "인벤토리를 공통 이동 규칙에 연결합니다. 소비 아이템은 클릭하면 먼저 사용합니다.",
    source: "src/Assets/00_Scripts/Items/Containers/InventoryContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["InventoryContainerAdapter ..|> IItemContainer", "InventoryContainerAdapter --> Storage"],
    members: [
      { sig: "-PlayerInventoryHud hud", desc: "칸이 바뀌면 다시 그릴 인벤토리 화면입니다." },
      { sig: "+ItemContainerType ContainerType", desc: "인벤토리임을 알려 줍니다." },
      { sig: "+SetSlot(x, y, itemId, amount) bool", desc: "있는 칸이면 아이템과 수량을 적습니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "놓은 칸으로 옮겨 달라고 요청합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "소비 아이템이면 먼저 사용하고, 쓰지 못했거나 다른 아이템이면 자동 이동을 요청합니다." },
      { sig: "+RefreshUI()", desc: "인벤토리 화면을 다시 그립니다." },
    ],
  }),
  StorageContainerAdapter: cls({
    title: "StorageContainerAdapter",
    summary: "창고를 공통 이동 규칙에 연결합니다.",
    source: "src/Assets/00_Scripts/Items/Containers/StorageContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["StorageContainerAdapter ..|> IItemContainer", "StorageContainerAdapter --> Storage"],
    members: [
      { sig: "-StoragePanelUI panelUI", desc: "칸이 바뀌면 다시 그릴 창고 화면입니다." },
      { sig: "+ItemContainerType ContainerType", desc: "창고임을 알려 줍니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "창고에 있는 칸인지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "놓은 칸으로 옮겨 달라고 요청합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "클릭한 아이템의 자동 이동을 요청합니다." },
      { sig: "+RefreshUI()", desc: "창고 화면을 다시 그립니다." },
    ],
  }),
  TargetInventoryContainerAdapter: cls({
    title: "TargetInventoryContainerAdapter",
    summary: "탐험 중에 연 상자를 공통 이동 규칙에 연결합니다.",
    source: "src/Assets/00_Scripts/Items/Containers/TargetInventoryContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager", "LootAutoPickup"],
    links: ["TargetInventoryContainerAdapter ..|> IItemContainer", "TargetInventoryContainerAdapter --> Storage"],
    members: [
      { sig: "-TargetInventoryHud hud", desc: "칸이 바뀌면 다시 그릴 상자 화면입니다." },
      { sig: "+ItemContainerType ContainerType", desc: "상자임을 알려 줍니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "상자에 있는 칸인지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "놓은 칸으로 옮겨 달라고 요청합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "클릭한 전리품의 자동 이동을 요청합니다." },
      { sig: "+RefreshUI()", desc: "상자 화면을 다시 그립니다." },
    ],
  }),
  EquipmentAdapter: cls({
    title: "EquipmentAdapter",
    summary: "장비창을 공통 이동 규칙에 연결합니다. 어느 칸에 놓아도 부위에 맞는 칸에 끼웁니다.",
    source: "src/Assets/00_Scripts/Items/Containers/EquipmentAdapter.cs",
    classes: ["IItemContainer", "EquipmentSlotRule", "EquipmentStatApplier", "Storage", "UIItemMoveManager"],
    intent: "부위 확인은 EquipmentSlotRule에, 능력치 반영은 EquipmentStatApplier에 맡기고, 장비창의 칸만 바꿉니다. 한 칸에는 장비 한 개만 들어갑니다.",
    links: ["EquipmentAdapter ..|> IItemContainer", "EquipmentAdapter --> Storage", "EquipmentAdapter ..> EquipmentSlotRule", "EquipmentAdapter --> EquipmentStatApplier"],
    members: [
      { sig: "-EquipmentHud hud", desc: "칸이 바뀌면 다시 그릴 장비창 화면입니다." },
      { sig: "-EquipmentStatApplier statApplier", desc: "끼고 벗은 장비의 능력치를 반영합니다." },
      { sig: "+CanDrop(payload, toX, toY) bool", desc: "장비이고, 맞는 칸에 낄 수 있는지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "부위에 맞는 칸을 찾아 그곳에 끼웁니다." },
      { sig: "+SetSlot(x, y, itemId, amount) bool", desc: "부위가 맞으면 장비를 끼우고 능력치를 바꿉니다. 맞지 않으면 받지 않습니다." },
      { sig: "+ClearSlot(x, y) bool", desc: "장비를 벗기고 그만큼 능력치를 뺍니다." },
      { sig: "+ApplyInitialEquippedStats()", desc: "장비창을 처음 준비할 때, 이미 끼고 있던 장비의 능력치를 반영합니다." },
      { sig: "+RefreshUI()", desc: "장비창 화면을 다시 그립니다." },
    ],
  }),
  Storage: cls({
    title: "Storage",
    summary: "인벤토리, 창고, 장비창, 상자가 똑같이 쓰는 칸 묶음입니다.",
    source: "src/Assets/00_Scripts/Items/Storage/Storage.cs",
    classes: ["StorageSlot", "StorageData", "StorageRepository", "CraftingStorageAdapter"],
    intent: "칸에 무엇이 몇 개 있는지만 압니다. 어느 화면에 그려지는지는 모릅니다. 크기는 창고 7×10, 인벤토리 5×2, 장비창 5×1, 상자 4×3입니다.",
    links: ["Storage *-- StorageSlot", "Storage --> StorageData"],
    members: [
      { sig: "-StorageSlot[,] slots", desc: "가로와 세로 자리로 찾는 칸들입니다." },
      { sig: "+LoadFromDB(rows)", desc: "칸을 모두 비운 뒤, 저장된 자리와 수량대로 채웁니다." },
      { sig: "+GetSlot(x, y) StorageSlot", desc: "그 자리의 칸을 찾아 줍니다." },
      { sig: "+SetItem(x, y, itemId, amount)", desc: "칸에 아이템과 수량을 적습니다." },
      { sig: "+ClearSlot(x, y)", desc: "칸 하나를 비웁니다." },
      { sig: "+ClearAll()", desc: "모든 칸을 비웁니다. 탐험에서 죽었을 때 인벤토리와 장비창에 씁니다." },
      { sig: "+CaptureItems()", desc: "모든 칸의 아이템과 수량을 복사해 둡니다." },
      { sig: "+RestoreItems(items)", desc: "복사해 둔 내용대로 모든 칸을 되돌립니다." },
      { sig: "+AddItem(itemId, amount) bool", desc: "같은 아이템이 덜 찬 칸부터 채우고, 남으면 빈칸에 넣습니다." },
      { sig: "+ExportToStorageData(storageType, saveId) List~StorageData~", desc: "채워진 칸만 저장용 데이터로 바꿉니다." },
    ],
  }),
  StorageSlot: cls({
    title: "StorageSlot",
    summary: "저장공간의 한 칸입니다.",
    source: "src/Assets/00_Scripts/Items/Storage/StorageSlot.cs",
    classes: ["Storage"],
    links: ["Storage *-- StorageSlot"],
    members: [
      { sig: "+int X", desc: "가로 자리입니다." },
      { sig: "+int Y", desc: "세로 자리입니다." },
      { sig: "+int ItemId", desc: "들어 있는 아이템의 ID입니다. 비어 있으면 -1입니다." },
      { sig: "+int Amount", desc: "들어 있는 수량입니다." },
      { sig: "+bool IsEmpty", desc: "아이템이 없거나 수량이 0이면 빈칸입니다." },
      { sig: "+SetItem(itemId, amount)", desc: "아이템과 수량을 적습니다. 수량이 0이면 칸을 비웁니다." },
      { sig: "+Clear()", desc: "칸을 비웁니다." },
    ],
  }),
  StorageData: cls({
    title: "StorageData",
    summary: "저장할 때 칸 하나를 옮겨 적는 데이터입니다. 저장 슬롯, 저장공간 종류, 아이템, 수량, 자리를 담습니다. 공개 코드에서는 이 데이터를 쓰는 StorageRepository를 볼 수 있습니다.",
    source: "src/Assets/00_Scripts/DataManagement/Saves/StorageRepository.cs",
    classes: ["Storage", "StorageRepository"],
    links: ["Storage --> StorageData", "StorageRepository --> StorageData"],
    members: [],
  }),
  StorageRepository: cls({
    title: "StorageRepository",
    summary: "저장용 데이터를 SQLite 표에 넣고, 저장 슬롯 번호로 다시 꺼냅니다.",
    source: "src/Assets/00_Scripts/DataManagement/Saves/StorageRepository.cs",
    classes: ["StorageData", "StorageItem", "DBLoader"],
    intent: "보관 아이템의 표를 읽고 쓰는 일을 여기로 모읍니다. 나머지 코드는 StorageData만 주고받습니다.",
    links: ["StorageRepository --> DBLoader", "StorageRepository --> StorageData", "StorageRepository --> StorageItem"],
    members: [
      { sig: "-DBLoader _dbLoader", desc: "SQLite 연결을 얻는 곳입니다." },
      { sig: "+GetBySaveId(saveId) IEnumerable~StorageData~", desc: "그 저장 슬롯의 아이템만 꺼냅니다." },
      { sig: "+Add(data)", desc: "칸 하나를 표의 행으로 넣습니다." },
      { sig: "+DeleteAllBySaveId(saveId)", desc: "그 저장 슬롯의 행을 모두 지웁니다. 새로 저장하기 전에 부릅니다." },
      { sig: "+MapFromRow(row) StorageData", desc: "표의 행을 저장용 데이터로 바꿉니다." },
      { sig: "+GetAll() IEnumerable~StorageData~", desc: "모든 저장 슬롯의 아이템을 꺼냅니다." },
    ],
  }),
  StorageItem: cls({
    title: "StorageItem",
    summary: "SQLite 저장 표의 한 행입니다. 칸 하나가 한 행이 됩니다.",
    source: "src/Assets/00_Scripts/DataManagement/Saves/PlayerStorageDB.cs",
    classes: ["StorageRepository", "StorageData"],
    links: ["StorageRepository --> StorageItem"],
    members: [
      { sig: "+int Id", desc: "행마다 자동으로 붙는 번호입니다." },
      { sig: "+int SaveId", desc: "저장 슬롯 번호입니다." },
      { sig: "+int StorageType", desc: "인벤토리, 창고, 장비창 중 어디인지 적습니다." },
      { sig: "+int ItemId", desc: "아이템 ID입니다." },
      { sig: "+int Quantity", desc: "수량입니다." },
      { sig: "+int X", desc: "가로 자리입니다." },
      { sig: "+int Y", desc: "세로 자리입니다." },
    ],
  }),
  DBLoader: cls({
    title: "DBLoader",
    summary: "게임에 들어 있는 SQLite 파일을 찾아 연결하고, 연결이 닫혀 있으면 다시 잇습니다.",
    source: "src/Assets/00_Scripts/DataManagement/Database/DBLoader.cs",
    classes: ["StorageRepository", "GameRepositories"],
    links: ["StorageRepository --> DBLoader", "GameRepositories --> DBLoader"],
    members: [
      { sig: "+Dictionary~string, SQLiteConnection~ dbConnections", desc: "파일 이름으로 찾는, 열어 둔 연결들입니다." },
      { sig: "-GetDatabaseFiles() string[]", desc: "StreamingAssets/DB 폴더에서 파일을 찾고, 찾은 목록을 다시 씁니다." },
      { sig: "+ConnectSQLite()", desc: "찾은 파일을 모두 연결합니다." },
      { sig: "+GetConnection(key) SQLiteConnection", desc: "이름에 맞는 연결을 줍니다. 닫혀 있으면 다시 연결합니다." },
    ],
  }),
  GameRepositories: cls({
    title: "GameRepositories",
    summary: "게임이 켜질 때 SQLite 파일마다 읽고 쓰는 창구를 하나씩 만들어 모아 둡니다.",
    source: "src/Assets/00_Scripts/DataManagement/Database/GameRepositories.cs",
    classes: ["DBLoader", "StorageRepository"],
    intent: "지금 게임이 쓰는 창구는 보관 아이템을 다루는 Storages입니다. 아이템 정보는 ScriptableObject에서, 몬스터와 상자의 자리는 씬의 표시점에서 읽습니다.",
    links: ["GameRepositories --> DBLoader", "GameRepositories --> StorageRepository"],
    members: [
      { sig: "+StorageRepository Storages", desc: "보관한 아이템을 저장하고 불러옵니다. SaveManager가 씁니다." },
      { sig: "+ItemRepository Items", desc: "아이템 표의 창구입니다. 불러 쓰는 코드는 없습니다." },
      { sig: "+MonsterSpawnPointRepository MonsterSpawns", desc: "몬스터 자리 표의 창구입니다. 불러 쓰는 코드는 없습니다." },
      { sig: "+ItemContainerSpawnPointRepository ItemContainerSpawns", desc: "상자 자리 표의 창구입니다. 불러 쓰는 코드는 없습니다." },
      { sig: "+SaveFileRepository SaveFiles", desc: "저장 파일 표의 창구입니다. 연결만 받아 두고 읽고 쓰는 함수는 없습니다." },
    ],
  }),
  PlayerRegionTracker: cls({
    title: "PlayerRegionTracker",
    summary: "플레이어가 지금 어느 지역에 있는지 알아내고, 지역이 바뀔 때만 알립니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/PlayerRegionTracker.cs",
    classes: ["ZoneController", "RegionGraph", "RegionRestrictions"],
    intent: "구역 켜기, 지역 음악과 음성, 금지구역에서 버틸 시간이 모두 같은 판정을 씁니다. 버틸 시간의 규칙은 팀원이 구현했습니다.",
    links: ["ZoneController --> PlayerRegionTracker"],
    members: [
      { sig: "+Region CurrentRegion", desc: "지금 있는 지역입니다. 바닥을 잠깐 놓치면 그대로 두고, 0.5초 넘게 어느 지역도 밟지 않으면 None입니다." },
      { sig: "+Action~Region~ OnRegionChanged", desc: "지역이 바뀌면 새 지역을 알리는 이벤트입니다." },
      { sig: "+RestrictedZoneCountdown RestrictedZoneCountdown", desc: "금지구역에서 버틸 시간을 줄입니다. 현재 지역을 매번 넘겨줍니다." },
      { sig: "+SetRegion(newRegion)", desc: "지역이 정말 바뀌었을 때만 기록하고 알립니다. 하이퍼루프로 도착했을 때도 부릅니다." },
      { sig: "-TryGetGroundRegion(region) bool", desc: "발밑으로 Raycast를 내려, 바닥의 RegionSurface에서 지역을 읽습니다." },
    ],
  }),
  ActiveRegionSelector: cls({
    title: "ActiveRegionSelector",
    summary: "플레이어가 있는 지역에서 어느 지역들을 켜 둘지 정합니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/ActiveRegionSelector.cs",
    classes: ["ZoneController", "RegionGraph", "RegionNodeData"],
    intent: "어디까지 깨워 둘지만 답하고, 오브젝트는 건드리지 않습니다. 깨울 범위를 바꾸려면 여기와 지역 데이터만 봅니다.",
    decision: "현재 지역만 켜 두면 경계 너머가 비어 있습니다. 너무 많이 켜 두면 먼 지역까지 계속 돌아갑니다.",
    final: "현재 지역에 RegionGraphSO가 적어 둔 이웃 지역을 더합니다. HashSet을 돌려주므로 같은 지역이 두 번 들어가지 않습니다.",
    next: "이웃만 봅니다. 거리나 움직이는 방향에 따라 범위를 바꾸지는 않습니다.",
    links: ["ZoneController --> ActiveRegionSelector", "ActiveRegionSelector --> RegionGraphSO"],
    members: [
      { sig: "-RegionGraphSO regionGraph", desc: "어느 지역이 서로 이웃인지 적은 데이터입니다." },
      { sig: "+ActiveRegionSelector(regionGraph)", desc: "사용할 지역 데이터를 받습니다." },
      { sig: "+Select(currentRegion) HashSet~Region~", desc: "현재 지역과 이웃 지역을 돌려줍니다. 지역 밖이면 비어 있습니다." },
    ],
  }),
  RegionGraph: cls({
    title: "RegionGraphSO",
    summary: "어느 지역이 서로 이웃인지 적어 둔 데이터입니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/RegionGraph.cs",
    classes: ["RegionNodeData", "ActiveRegionSelector"],
    intent: "맵의 이웃 관계를 바꿀 때 코드를 고치지 않고 에디터에서 이 데이터만 고칩니다.",
    links: ["RegionGraphSO *-- RegionNodeData", "ActiveRegionSelector --> RegionGraphSO"],
    members: [
      { sig: "+List~RegionNodeData~ nodes", desc: "지역마다 하나씩 있는 이웃 목록입니다." },
    ],
  }),
  RegionNodeData: cls({
    title: "RegionNodeData",
    summary: "지역 하나와 그 이웃 지역들입니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/RegionGraph.cs",
    classes: ["RegionGraph"],
    links: ["RegionGraphSO *-- RegionNodeData"],
    members: [
      { sig: "+Region region", desc: "기준이 되는 지역입니다." },
      { sig: "+List~Region~ adjacentRegions", desc: "함께 켜 둘 이웃 지역들입니다." },
    ],
  }),
  RegionZoneEntry: cls({
    title: "RegionZoneEntry",
    summary: "지역 이름과 실제 오브젝트 묶음을 짝지어, 에디터에서 볼 수 있게 합니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/RegionZoneEntry.cs",
    classes: ["ZoneController", "Zone"],
    links: ["ZoneController --> RegionZoneEntry", "RegionZoneEntry --> Zone"],
    members: [
      { sig: "+Region region", desc: "지역 이름입니다." },
      { sig: "+Zone zone", desc: "그 지역의 오브젝트 묶음입니다." },
    ],
  }),
  ZoneController: cls({
    title: "ZoneController",
    summary: "지역이 바뀌면 필요한 구역만 켜고 멀어진 구역은 끕니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/ZoneController.cs",
    classes: ["PlayerRegionTracker", "ActiveRegionSelector", "RegionZoneEntry", "Zone"],
    intent: "켤 지역은 ActiveRegionSelector가 정하고, 여기서는 켜고 끄기만 합니다. 이전과 달라진 구역만 바꿔서, 이미 켜진 구역은 건드리지 않습니다.",
    links: ["ZoneController --> PlayerRegionTracker", "ZoneController --> ActiveRegionSelector", "ZoneController --> Zone"],
    members: [
      { sig: "-RegionGraphSO regionGraph", desc: "ActiveRegionSelector에 넘겨줄 지역 데이터입니다." },
      { sig: "-ActiveRegionSelector activeRegionSelector", desc: "켜 둘 지역을 정합니다." },
      { sig: "-Dictionary~Region, Zone~ regionZoneMap", desc: "지역 이름으로 구역을 찾습니다." },
      { sig: "-HashSet~Region~ activeRegions", desc: "지금 켜져 있는 지역들입니다." },
      { sig: "-InitializeZones()", desc: "탐험을 시작할 때 모두 끄고, 필요한 구역만 켭니다." },
      { sig: "-HandleRegionChanged(region)", desc: "바뀐 지역을 받아 켜 둘 지역을 다시 구합니다." },
      { sig: "+GetZone(region) Zone", desc: "그 지역의 구역을 찾아 줍니다." },
      { sig: "-UpdateZones(nextRegions)", desc: "새로 들어온 지역은 켜고, 빠진 지역은 끕니다." },
    ],
  }),
  Zone: cls({
    title: "Zone",
    summary: "지역 하나의 오브젝트 묶음입니다. 처음 켜질 때 몬스터와 상자를 놓습니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/Zone.cs",
    classes: ["ZoneController", "RegionZoneEntry", "MonsterSpawner", "ItemContainerSpawner"],
    intent: "맵, 몬스터, 상자가 같은 묶음 안에 있어, 구역 하나를 끄면 함께 멈춥니다. 몬스터 종류는 지역마다 정한 비율로 뽑습니다.",
    links: ["ZoneController --> Zone", "Zone --> MonsterSpawner", "Zone --> ItemContainerSpawner"],
    members: [
      { sig: "+Region RegionType", desc: "이 구역이 어느 지역인지 알려 줍니다." },
      { sig: "-ZoneMonsterSpawnTable _spawnTable", desc: "이 지역에 나올 몬스터와 그 비율입니다." },
      { sig: "-SpawnMonster()", desc: "구역 안의 표시점마다 몬스터를 놓습니다." },
      { sig: "-SpawnItemContainer()", desc: "구역 안의 표시점마다 그 표시점에 정해 둔 종류의 상자를 놓습니다." },
      { sig: "-HandleMonsterDead(monster)", desc: "죽은 몬스터를 목록에서 뺍니다." },
    ],
  }),
  RegionRestrictions: cls({
    title: "RegionRestrictions",
    owner: "both",
    summary: "이번 탐험에서 어디가 금지구역이고 어디서 탈출할 수 있는지 정하고, 묻는 곳에 답합니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/RegionRestrictions.cs",
    classes: ["zone-state-api", "ZoneState", "InGameSceneController", "PlayerRegionTracker"],
    intent: "두 목록을 바꾸는 곳은 이 클래스뿐입니다. 다른 기능은 묻거나 알림을 받기만 합니다.",
    decision: "금지구역은 시간, 소리, 지도에 함께 영향을 줍니다. 답이 두 곳에서 나오면 기능마다 다르게 행동할 수 있습니다.",
    final: "탐험 하나에 하나만 만듭니다. 시작할 때 탈출할 수 있는 지역을 뽑고, 시간 단계가 바뀔 때마다 금지구역을 정한 수만큼 늘립니다. 마지막 한 곳은 남겨 둡니다.",
    next: "누구나 Current로 읽을 수 있어, 어떤 기능이 쓰는지는 코드를 찾아봐야 알 수 있습니다.",
    links: ["RegionRestrictions ..> ZoneState", "InGameSceneController --> RegionRestrictions"],
    members: [
      { sig: "+RegionRestrictions Current", desc: "지금 탐험의 지역 상태입니다. 탐험 밖에서는 없습니다." },
      { sig: "+event OnZoneStateChanged", desc: "금지구역이 늘면 전체 금지구역을 알리는 이벤트입니다. 지도가 받습니다." },
      { sig: "+RegionRestrictions(excludedRegions, restrictedCountPerCycle, escapableCount)", desc: "제외할 지역과 늘릴 수를 받고, 탈출할 수 있는 지역을 무작위로 뽑습니다." },
      { sig: "+Begin()", desc: "탐험이 시작될 때 모두가 이 상태를 읽게 합니다." },
      { sig: "+End()", desc: "탐험이 끝나면 상태를 거둡니다." },
      { sig: "+IsRestricted(region) bool", desc: "금지구역인지 답합니다. 버틸 시간, 지역 음성, 지도가 묻습니다." },
      { sig: "+IsEscapable(region) bool", desc: "탈출할 수 있는 지역인지 답합니다. 하이퍼루프가 묻습니다." },
      { sig: "+RestrictMore(day, state)", desc: "낮·밤·새벽이 바뀔 때 금지구역을 늘리고 알립니다." },
    ],
  }),
  ZoneState: cls({
    title: "ZoneState",
    owner: "both",
    summary: "지역이 금지구역인지, 평소 상태인지 나타내는 이름입니다. 지도의 색을 정하는 데 씁니다.",
    source: "src/Assets/00_Scripts/Exploration/Zones/ZoneState.cs",
    classes: ["RegionRestrictions", "zone-state-api"],
    annotation: "enumeration",
    links: ["RegionRestrictions ..> ZoneState"],
    members: [
      { sig: "+RestrictedArea", desc: "금지구역입니다. 지도에 붉게 칠합니다." },
      { sig: "+NormalArea", desc: "평소 상태입니다. 지도의 처음 색입니다." },
      { sig: "+WarningArea", desc: "곧 금지될 지역입니다. 지도 색만 정해져 있고, 이 상태로 바꾸는 코드는 없습니다." },
    ],
  }),
  MonsterSpawner: cls({
    title: "MonsterSpawner",
    summary: "구역이 처음 켜질 때, 정해진 자리마다 몬스터를 놓습니다.",
    source: "src/Assets/00_Scripts/Exploration/Spawning/MonsterSpawner.cs",
    classes: ["Zone", "ItemContainerSpawner"],
    intent: "어떤 몬스터를 어디에 놓을지는 Zone이 정합니다. 여기서는 받은 목록대로 꺼내 놓기만 합니다.",
    final: "몬스터는 새로 만들지 않고 보관해 둔 것을 꺼내 쓰며, 놓을 때 자리와 능력치를 다시 정합니다.",
    links: ["Zone --> MonsterSpawner"],
    members: [
      { sig: "+Spawn(spawnPoints, parent) List~GameObject~", desc: "자리 목록대로 몬스터를 놓고, 구역과 함께 꺼지도록 구역 아래에 둡니다." },
      { sig: "-SpawnOne(spawnPoint) GameObject", desc: "종류에 맞는 몬스터를 꺼내 자리와 능력치를 정합니다." },
    ],
  }),
  ItemContainerSpawner: cls({
    title: "ItemContainerSpawner",
    summary: "구역 안의 정해진 자리에 전리품 상자를 놓고 내용물을 준비시킵니다.",
    source: "src/Assets/00_Scripts/Exploration/Spawning/ItemContainerSpawner.cs",
    classes: ["Zone", "LootContainer", "MonsterSpawner"],
    intent: "상자를 놓는 일만 맡고, 무엇이 들어갈지는 상자에 맡깁니다.",
    links: ["Zone --> ItemContainerSpawner", "ItemContainerSpawner ..> LootContainer"],
    members: [
      { sig: "+SpawnOne(spawnPoint, parent) GameObject", desc: "상자를 꺼내 자리와 크기를 맞추고, 그 자리에 정한 종류로 채우게 합니다." },
    ],
  }),
  LootContainer: cls({
    title: "LootContainer",
    summary: "플레이어가 여는 전리품 상자입니다. 열면 내용물 창을 띄우고, 멀어지면 닫습니다.",
    source: "src/Assets/00_Scripts/Items/Loot/LootContainer.cs",
    classes: ["LootRuntime", "Storage", "LootAutoPickup", "ItemContainerSpawner"],
    intent: "상자 안도 인벤토리와 같은 Storage 칸으로 만들어, 같은 이동 규칙으로 꺼내게 했습니다.",
    decision: "상자와 시체는 보관했다가 다시 꺼내 씁니다. 비우지 않으면 앞에 들어 있던 전리품이 그대로 보입니다.",
    final: "종류를 정한 뒤 한 번 채웁니다. 몬스터가 남기는 시체 상자는 죽을 때마다 비우고 새로 채웁니다. 상자가 사라지면 보고 있던 창도 닫습니다.",
    links: ["LootContainer --> LootRuntime", "LootContainer *-- Storage"],
    members: [
      { sig: "-Storage lootStorage", desc: "상자 안의 칸 4×3개입니다." },
      { sig: "+Initialize(spawnpoint)", desc: "놓을 자리의 상자 종류를 받아 그 종류로 채웁니다." },
      { sig: "+Refill()", desc: "앞의 내용물을 버리고 새로 뽑아 채웁니다." },
      { sig: "+Interact()", desc: "상자를 열어 내용물 창을 띄웁니다." },
      { sig: "-CheckPlayerDistance()", desc: "플레이어가 멀어지면 창을 닫습니다." },
    ],
  }),
  LootRuntime: cls({
    title: "LootRuntime",
    summary: "상자 종류에 맞는 전리품 표를 찾아 이번에 나올 아이템을 뽑습니다.",
    source: "src/Assets/00_Scripts/Items/Loot/LootRuntime.cs",
    classes: ["LootContainer", "LootTableSO"],
    intent: "무엇이 얼마나 나올지는 데이터로 두고, 코드는 뽑기만 합니다.",
    links: ["LootContainer --> LootRuntime", "LootRuntime --> LootTableSO"],
    members: [
      { sig: "+GetLootEntries(containerType) LootEntry[]", desc: "상자 종류에 맞춰 새로 뽑은 아이템과 수량을 줍니다." },
      { sig: "+InitializeLoot(containerType)", desc: "종류에 맞는 표를 찾아 뽑습니다. 표가 없으면 빈 상자로 둡니다." },
    ],
  }),
  LootTableSO: cls({
    title: "LootTableSO",
    summary: "상자 종류마다 나올 수 있는 아이템과 확률을 적어 둔 표입니다.",
    source: "src/Assets/00_Scripts/DataManagement/Items/LootTableSO.cs",
    classes: ["LootRuntime"],
    intent: "상자 구성을 바꿀 때 코드를 고치지 않고 표만 고치게 했습니다.",
    links: ["LootRuntime --> LootTableSO"],
    members: [
      { sig: "+ContainerType ContainerType", desc: "이 표를 쓰는 상자의 종류입니다." },
      { sig: "+Roll() LootEntry[]", desc: "후보마다 따로 확률을 굴려, 나온 아이템과 수량을 줍니다." },
    ],
  }),
  CraftingWorkbenchUI: cls({
    title: "CraftingWorkbenchUI",
    summary: "만들 장비를 고르면 제작 트리를 보여 주고, 만들기를 실행합니다.",
    source: "src/Assets/00_Scripts/Crafting/Workbench/CraftingWorkbenchUI.cs",
    classes: ["CraftSearchTable", "CraftTreeBuilder", "CraftTreeRenderer", "CraftingService"],
    intent: "화면은 고른 장비를 기억하고 각 담당에게 일을 넘깁니다. 트리를 만드는 일과 재료를 쓰는 일은 하지 않습니다.",
    final: "트리의 재료를 누르면 그 재료의 트리로 바뀝니다. 만든 뒤에는 인벤토리와 트리를 다시 그려 남은 수량을 보여 줍니다.",
    links: ["CraftingWorkbenchUI --> CraftSearchTable", "CraftingWorkbenchUI --> CraftTreeBuilder", "CraftingWorkbenchUI --> CraftTreeRenderer", "CraftingWorkbenchUI --> CraftingService"],
    members: [
      { sig: "+ShowTree(rootItemId)", desc: "고른 장비의 제작 트리를 만들어 그립니다." },
      { sig: "-OnNodeClicked(clickedNode)", desc: "트리에서 누른 재료를 새 목표로 삼습니다." },
      { sig: "+OnClick_Craft()", desc: "재료가 모이면 만들고 화면을 새로 그립니다." },
    ],
  }),
  CraftSearchTable: cls({
    title: "CraftSearchTable",
    summary: "레시피가 있는 아이템을 모두 늘어놓고, 누른 것을 제작 목표로 알립니다.",
    source: "src/Assets/00_Scripts/Crafting/Workbench/CraftSearchTable.cs",
    classes: ["CraftingWorkbenchUI", "CraftRecipeDatabase"],
    intent: "목록은 레시피에서 만들어, 레시피를 더하면 목록에도 나타나게 했습니다.",
    links: ["CraftingWorkbenchUI --> CraftSearchTable", "CraftSearchTable --> CraftRecipeDatabase"],
    members: [
      { sig: "+Initialize(onItemSelected, recipeDatabase)", desc: "레시피 목록과, 아이템을 골랐을 때 알릴 곳을 받습니다." },
      { sig: "+Refresh()", desc: "레시피마다 아이템 칸을 다시 만듭니다." },
    ],
  }),
  CraftRecipeDatabase: cls({
    title: "CraftRecipeDatabase",
    summary: "레시피를 모아 두고, 만들 아이템으로 필요한 재료를 찾아 줍니다.",
    source: "src/Assets/00_Scripts/Crafting/Recipes/CraftRecipeDatabase.cs",
    classes: ["CraftRecipe", "CraftTreeBuilder", "CraftSearchTable"],
    intent: "제작 트리와 아이템 목록이 같은 레시피를 읽게 했습니다.",
    links: ["CraftRecipeDatabase o-- CraftRecipe", "CraftTreeBuilder --> CraftRecipeDatabase"],
    members: [
      { sig: "+TryGetRecipeByResultItemId(itemId, recipe) bool", desc: "그 아이템을 만드는 레시피가 있으면 찾아 줍니다. 없으면 가장 아래 재료입니다." },
      { sig: "+GetAllRecipes()", desc: "등록한 레시피를 모두 줍니다." },
    ],
  }),
  CraftRecipe: cls({
    title: "CraftRecipe",
    summary: "재료 두 가지와, 그것으로 만드는 아이템을 적은 레시피입니다.",
    source: "src/Assets/00_Scripts/Crafting/Recipes/CraftRecipe.cs",
    classes: ["CraftRecipeDatabase"],
    intent: "재료를 두 가지로 정해, 어떤 장비든 같은 모양의 트리로 펼쳐집니다.",
    links: ["CraftRecipeDatabase o-- CraftRecipe"],
    members: [
      { sig: "+int ResultItemId", desc: "만들어지는 아이템입니다." },
      { sig: "+int ResultAmount", desc: "한 번 만들 때 나오는 수량입니다." },
      { sig: "+CraftIngredient IngredientA", desc: "첫째 재료와 수량입니다." },
      { sig: "+CraftIngredient IngredientB", desc: "둘째 재료와 수량입니다." },
    ],
  }),
});

const cases = [
  {
    id: "zone-culling",
    step: "탐험",
    scope: "플레이어가 선 지역(Region)과 이웃 지역의 오브젝트 묶음(Zone)만 켜는 활성화, 지역 인접 그래프, 현재 지역 판정, 몬스터·상자 배치",
    heroMedia: "zoneCulling",
    heroStat: { value: "4.75ms → 2.75ms", label: "같은 게임 씬에서 Update에 걸린 CPU 시간 (모든 Zone을 켠 상태 대비)", note: "개발 환경(9950X)에서 측정" },
    title: "지금 있는 곳과 그 옆만 깨어 있는 맵",
    nodeId: "zone-culling",
    card: "지역을 옮겨 다니며 싸우고 줍는 탐험이 끊기지 않도록, 플레이어가 있는 지역과 바로 옆 지역만 깨워 두는 맵",
    play: "플레이어가 지역 경계를 넘으면 오브젝트 목록에서 새로 가까워진 지역이 켜지고, 멀어진 지역은 꺼집니다. 같은 게임 씬의 Update CPU는 약 4.75ms에서 2.75ms로 줄었습니다(약 42%).",
    intent: "탐험에서 플레이어는 지역을 옮겨 다니며 상자를 열고 몬스터와 싸웁니다. 전투와 파밍이 재미있어도 맵 전체가 계속 돌아가 끊긴다면 그 흐름이 먼저 무너진다고 봤습니다. 먼 지역까지 모두 Update를 돌리고 메모리를 차지하면 결국 사양을 잡아먹어 플레이 경험을 해칩니다.",
    design: "그래서 맵을 지역 단위로 나누고, 플레이어가 있는 지역과 바로 옆 지역만 깨워 두기로 했습니다. 지역끼리의 인접 관계는 코드가 아니라 데이터로 두고, 몬스터와 상자가 놓일 자리는 각 지역 안에 표시점으로 두어 지역과 함께 켜지고 꺼지게 했습니다. 금지구역·하이퍼루프 같은 지역 기반 기능(팀원 구현)도 같은 지역 구분을 쓰도록 했습니다.",
    build: "플레이어 발밑으로 Raycast를 내려 현재 지역을 확인하고, 지역이 바뀔 때만 알립니다. 그러면 지역 그래프에서 현재 지역과 이웃 지역을 구해 이전에 켜 둔 집합과의 차이만 켜고 끕니다. 화면에 그리지 않는 렌더링 컬링이 아니라 Zone 오브젝트 자체를 켜고 끄는 방식입니다. 지역이 처음 켜질 때 표시점마다 몬스터와 상자를 놓고, 몬스터 종류는 지역마다 정한 비율로 뽑습니다. 어디가 금지구역이고 어디서 탈출할 수 있는지는 RegionRestrictions 한 곳에 물어봅니다. 그 규칙은 팀원이 구현했습니다.",
    problems: [
      { problem: "맵 전체와 몬스터·상자를 켜 둔 상태에서는 같은 게임 씬의 Update CPU가 약 4.75ms였고, 플레이 중 끊김이 있었습니다. 모든 Zone을 계속 켜 두는 방식과 플레이어 위치 기준으로 필요한 지역만 켜는 방식을 비교했습니다.", judgment: "탐험 중의 끊김은 전투·파밍의 재미보다 먼저 체감되고, 플레이어가 닿지 않는 먼 지역의 Update와 메모리는 사양만 잡아먹고 경험에 보태는 것이 없으므로 처리하지 않는 것이 맞다고 판단했습니다.", solution: "현재 지역과 인접 지역만 활성 집합으로 유지하고, 지역이 바뀔 때 이전 집합과의 차이만 HashSet으로 계산해 필요한 Zone만 켜고 끄게 했습니다." },
    ],
    structure: ["PlayerRegionTracker", "바닥 Raycast", "OnRegionChanged", "ActiveRegionSelector", "HashSet 차집합", "Zone SetActive"],
    implementation: "PlayerRegionTracker가 Region 변경 이벤트를 보내면 ActiveRegionSelector가 RegionGraphSO의 이웃 정보로 켜 둘 지역을 정합니다. ZoneController는 지금 켜진 집합과 다음 집합의 차이만 계산해 필요한 Zone에만 SetActive를 호출합니다. 금지구역과 탈출할 수 있는 지역은 구역을 켜고 끄는 코드와 떨어진 RegionRestrictions가 답합니다.",
    evidence: "동일 게임 씬 개발 환경(9950X)에서 전체 Zone 활성 상태와 Update CPU를 비교했습니다. 약 4.75ms에서 2.75ms로, 평균 기준 약 42% 줄었습니다. 실제 플레이에서도 전체를 켜 둔 상태보다 끊김이 줄어드는 것을 확인했습니다.",
    feedback: "지역 인접 그래프(RegionGraph)를 사람이 직접 설정해야 합니다. 맵 데이터에서 인접 관계를 뽑아내거나 검증하는 편집 도구가 있으면 설정 실수를 줄일 수 있습니다.",
  },
  {
    id: "item-container",
    step: "파밍·보관",
    scope: "인벤토리·창고·장비창·루팅창 이동 규칙(퀵무브·장비 교체 포함), 상자 루팅 테이블, SQLite 저장",
    heroMedia: "itemContainer",
    title: "들고 나온 전리품이 그대로 남는 저장공간",
    nodeId: "item-container-transaction",
    card: "상자에서 주운 전리품을 루팅창·인벤토리·창고·장비창 사이로 같은 규칙으로 옮기고, 탈출 뒤 정리한 상태 그대로 다음 탐험까지 남기는 저장공간",
    play: "아이템을 칸에 옮겨 담고 저장하면 'DB 저장 완료'가 뜹니다. 씬을 다시 실행해도 같은 아이템이 같은 칸에 그대로 돌아옵니다.",
    intent: "살아서 탈출하면 전리품이 다음 탐험의 장비와 재료로 남고, 죽으면 입고 있던 장비와 인벤토리에 든 아이템을 모두 잃는 것이 이 게임의 긴장감입니다. 그래서 아이템을 화면 속 숫자가 아니라 플레이어가 위험을 감수해 얻은 재산으로 봤습니다.",
    design: "창고·장비·루팅을 각각의 UI 기능으로 따로 붙이지 않고, 전리품을 줍고 → 옮기고 → 보관하고 → 다음 실행까지 남기는 하나의 흐름으로 설계했습니다. 어느 저장공간 사이를 오가도 아이템이 복사되거나 사라지지 않아야 하고, 플레이어가 정리한 자리 그대로 남아야 했습니다.",
    build: "인벤토리·창고·장비창·루팅창을 모두 하나의 공통 규칙(읽기·검증·옮기기·비우기·화면 갱신)으로 다루고, 칸 수나 능력치 반영 같은 차이는 저장공간마다 붙인 어댑터가 맡게 했습니다. 창 종류에 따른 합치기·교환 조건은 UIItemMoveManager가, 장비 부위는 EquipmentSlotRule이 봅니다. 이동 요청은 한 곳에서 검증한 뒤 옮기거나 맞바꾸고, 중간 기록에 실패하면 원래 칸으로 되돌립니다. 퀵무브의 목적지는 QuickMoveDestinationPolicy가 열린 창에 맞춰 정합니다. 인벤토리에서 누르면 소모품은 먼저 사용해 보고, 나머지는 루팅창, 창고 순서로 열린 곳에 보내고, 둘 다 닫혀 있고 장비창이 열려 있으면 장비만 장비창으로 보냅니다. 다른 창에서 누르면 인벤토리로 옵니다. 탐험에서 죽으면 그 순간 인벤토리와 장비창을 비우고 저장합니다. 저장할 때는 비어 있지 않은 칸만 저장 데이터로 바꿔 세이브 번호와 함께 SQLite에 넣고, 불러올 때 저장공간별로 다시 나눠 채웁니다.",
    problems: [
      { problem: "창고를 추가하려 할 때 인벤토리·장비·루팅 코드가 서로를 직접 참조하고 있었습니다. 퀵무브나 장비 교체를 붙일수록 여러 클래스를 함께 고쳐야 했고, 저장공간마다 이동 규칙이 조금씩 달라졌습니다.", judgment: "전리품은 플레이어의 재산이므로, 어느 저장공간 사이를 오가든 같은 규칙으로 검증돼야 복사·증발 없이 믿고 옮길 수 있다고 판단했습니다. 그래서 저장공간의 종류가 아니라 아이템 이동의 공통 규칙을 먼저 분리했습니다.", solution: "공통 컨테이너 규격(IItemContainer)과 저장공간별 어댑터, 이동을 조율하는 UIItemMoveManager로 나눴습니다. 이후 창고는 화면과 어댑터를 더하는 것만으로 같은 이동 흐름에 연결됐습니다." },
      { problem: "게임 중에는 2차원 칸 배열이 다루기 편하지만, SQLite에는 어느 세이브 슬롯의 어느 저장공간에 어떤 아이템이 몇 개, 어느 좌표에 있는지가 필요했습니다.", judgment: "탈출 뒤 플레이어가 직접 정리한 상태가 다음 실행에서도 그대로 남아야 전리품이 다음 탐험으로 이어진다고 판단했습니다. 제작 레시피 같은 고정 데이터와 플레이어가 가진 전리품은 따로 저장해야 했습니다.", solution: "게임 중 저장공간을 DB 행과 직접 묶지 않고, 저장 시점에만 비어 있지 않은 칸을 저장 데이터(저장공간 종류·세이브 ID·아이템·수량·좌표)로 바꿔 넣었습니다. 불러올 때는 세이브 ID로 조회해 저장공간별로 복원합니다." },
    ],
    structure: ["UI 이동 요청", "UIItemMoveManager", "IItemContainer", "컨테이너별 Adapter", "검증·이동·스왑", "StorageData", "StorageRepository·SQLite"],
    implementation: "IItemContainer는 칸 조회·검증·이동의 공통 계약을 제공하고, 인벤토리·창고·장비·루팅 컨테이너는 Adapter로 각 규칙을 적용합니다. UIItemMoveManager는 이동 요청의 검증과 갱신 순서를 조율하고, 목적지는 QuickMoveDestinationPolicy에, 장비 부위는 EquipmentSlotRule에 묻습니다. 저장은 Storage.ExportToStorageData → SaveManager → StorageRepository 순서로 SQLite에 넣고, GetBySaveId로 복원합니다.",
    evidence: "창고·장비창·인벤토리 사이 이동과 저장 결과를 실행 화면으로 확인했습니다. 저장 전후 아이템 총량을 자동으로 검증하는 장치는 없습니다.",
    feedback: "루팅창·창고·장비창 사이를 오가는 이동과 퀵무브는 영상으로 남기지 못했습니다. 퀵무브는 장비창을 빼면 빈칸만 찾아, 같은 아이템이 덜 찬 칸이 있어도 먼저 합치지 않습니다. 저장은 기존 행을 지운 뒤 다시 넣으므로, 그 사이에 게임이 꺼지면 저장이 온전하지 않을 수 있습니다. 다시 만든다면 이 두 단계를 하나로 묶고, 저장 전후의 아이템 총량을 비교하는 검사를 두겠습니다.",
  },
  {
    id: "crafting-tree",
    step: "제작",
    scope: "ScriptableObject 레시피, 재귀 제작 트리와 제작 UI, 제작 처리(재료 확인·차감·결과 지급)",
    heroMedia: "craftingTree",
    title: "다음 탐험의 목표가 되는 제작 트리",
    nodeId: "recursive-crafting-tree",
    card: "상위 장비 하나를 고르면 최하위 재료와 지금 가진 수량까지 한 화면에 펼쳐, 다음 탐험에서 무엇을 챙겨 올지 정하게 하는 제작 트리",
    play: "목록에서 장비를 고르면 그 장비를 만드는 재료가 최하위까지 트리로 펼쳐지고, 재료마다 보유/필요 수량(예: 0/1)이 붙고, 보유 수량이 모자라면 그 숫자가 빨갛게 표시돼 무엇을 더 구해야 하는지 바로 보입니다.",
    intent: "제작을 운 좋게 얻은 재료를 소비하는 기능이 아니라, '이번에는 무엇을 더 챙겨 나와야 하나'를 정하게 하는 목표로 만들고 싶었습니다. 그래야 탈출해서 가져온 전리품이 다음 탐험의 목표로 이어집니다.",
    design: "상위 장비 하나를 고르면 최하위 재료까지의 관계와 지금 가진 수량을 함께 보여 줍니다. 실제 제작은 고른 장비의 바로 아래 재료 두 개부터 한 단계씩 진행하고, 재료는 인벤토리와 창고를 합쳐 셉니다.",
    build: "레시피는 결과 아이템과 재료 두 개를 가진 ScriptableObject로 관리합니다. 트리 생성기가 레시피를 재귀로 따라가 최하위 재료까지 완성된 트리를 먼저 만들고, 화면은 완성된 트리만 그립니다. 제작 처리는 인벤토리·창고 수량을 확인해 재료를 차감한 뒤 결과물을 인벤토리에, 자리가 없으면 창고에 넣습니다. 두 곳 모두 자리가 없으면 인벤토리와 창고를 만들기 전으로 되돌려 재료가 그대로 남습니다.",
    problems: [
      { problem: "재료가 여러 단계로 이어져 있어, 재료를 조회하는 동안 화면을 단계별로 붙여 나가면 관계가 덜 완성된 상태가 그대로 보였습니다. 조회하며 단계별로 갱신하는 방식과, 관계를 먼저 완성한 뒤 한 번에 출력하는 방식을 비교했습니다.", judgment: "기다리는 시간보다 정보가 덜 완성된 채 바뀌는 화면이 더 답답하고, 목표 전체를 한 번에 봐야 다음 탐험에서 챙길 재료를 정할 수 있다고 판단했습니다.", solution: "CraftTreeBuilder가 레시피를 재귀 탐색해 완성된 CraftTreeNode를 돌려주고, CraftTreeRenderer는 완성된 결과만 출력하도록 책임을 나눴습니다. 실제 제작은 CraftingService가 따로 맡습니다." },
    ],
    structure: ["상위 아이템 선택", "CraftRecipe", "CraftTreeBuilder 재귀 탐색", "CraftTreeNode 완성", "CraftTreeLayout 자리 계산", "CraftTreeRenderer", "CraftingService"],
    implementation: "CraftTreeBuilder가 레시피와 하위 재료를 재귀적으로 완성한 뒤 CraftTreeNode를 반환하고, CraftTreeLayout이 재료마다 놓일 자리를 계산하고, CraftTreeRenderer가 완성된 결과만 UI로 변환합니다. CraftingService는 CraftingStorageAdapter로 인벤토리·창고 수량을 합쳐 재료를 확인하고, 차감과 지급을 한 묶음으로 처리합니다. 둘 중 하나라도 실패하면 복사해 둔 칸으로 되돌립니다.",
    evidence: "상위 장비 선택부터 최하위 재료·보유 수량 표시, 중간 재료 제작까지 실행 화면으로 확인했습니다. 처리 시간은 따로 측정하지 않았습니다.",
    feedback: "중간 재료를 실제로 만들어 목표 장비까지 올라가는 과정은 영상으로 남기지 못했습니다. 조회할 때마다 트리와 UI를 새로 만들어, 레시피가 늘어나면 캐싱이 필요합니다. 만들기에 실패해도 이유가 화면에 나오지 않습니다.",
  },
];

// 탐색기 노드의 담당 표시. owner가 없으면 직접 구현이다.
const codeOwnerTag = {
  both: { tree: "직접 + 팀원", summary: "규칙은 팀원 구현, 한 클래스로 모은 것은 직접" },
};

const treeGroups = [
  { title: "전체 구조", ids: ["overview"] },
  { title: "파트 1 · 탐험 · 지역 활성화", ids: ["zone-culling", "PlayerRegionTracker", "ZoneController", "ActiveRegionSelector", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "Zone", "MonsterSpawner", "ItemContainerSpawner"] },
  { title: "파트 1 · 탐험 · 금지구역과 탈출", ids: ["zone-state-api", "RegionRestrictions", "ZoneState", "InGameSceneController"] },
  { title: "파트 2 · 파밍·보관 · 이동 규칙", ids: ["item-container-transaction", "UIItemMoveManager", "QuickMoveDestinationPolicy", "EquipmentSlotRule", "EquipmentStatApplier", "IItemContainer", "InventoryContainerAdapter", "StorageContainerAdapter", "TargetInventoryContainerAdapter", "EquipmentAdapter", "Storage", "StorageSlot"] },
  { title: "파트 2 · 파밍·보관 · 상자 내용물", ids: ["LootContainer", "LootRuntime", "LootTableSO", "LootAutoPickup"] },
  { title: "파트 2 · 파밍·보관 · 저장", ids: ["storage-persistence", "LobbySceneController", "StorageData", "StorageRepository", "StorageItem", "DBLoader", "GameRepositories"] },
  { title: "파트 3 · 제작", ids: ["recursive-crafting-tree", "CraftingWorkbenchUI", "CraftSearchTable", "CraftRecipeDatabase", "CraftRecipe", "CraftTreeBuilder", "CraftTreeNode", "CraftTreeLayout", "CraftTreeRenderer", "CraftingService", "CraftingStorageAdapter"] },
  { title: "그 밖의 코드 · 씬·UI 기반", ids: ["scene-ui-lifecycle", "SceneController", "GameSceneManager", "SceneEnterContext", "NewUIManager", "UIPanel", "UIPanelButton"] },
];

const expandedTreeGroups = new Set();
let treeSearchQuery = "";

let currentNodeId = "overview";
let currentCaseId = null;
// 보고 있는 화면: "cases"(기획 지도) | "stage"(단계) | "case"(파트 글) | "code"(부록 코드).
let currentView = "cases";
// 전체 코드에서 되돌아갈 마지막 단계나 파트: { kind: "stage" | "case", id }.
let lastPlace = null;
let currentCodeFiles = [];
let graphScale = 1;
let graphBaseSize = { width: 760, height: 420 };
const navStack = [];

const els = {
  layout: document.getElementById("layout"),
  caseHub: document.getElementById("case-hub"),
  stageView: document.getElementById("stage-view"),
  appendixBar: document.getElementById("appendix-bar"),
  caseCards: document.getElementById("case-card-list"),
  caseDetail: document.getElementById("case-detail"),
  tree: document.getElementById("tree"),
  treeSearch: document.getElementById("explorer-search"),
  title: document.getElementById("node-title"),
  summary: document.getElementById("node-summary"),
  graphWrap: document.getElementById("graph-wrap"),
  graph: document.getElementById("graph"),
  detailGrid: document.getElementById("detail-grid"),
  scriptSection: document.getElementById("script-section"),
  evidenceSection: document.getElementById("evidence-section"),
  codePanel: document.getElementById("code-panel"),
  codeResizer: document.getElementById("code-resizer"),
  intent: document.getElementById("intent"),
  issue: document.getElementById("issue"),
  final: document.getElementById("final"),
  next: document.getElementById("next"),
  scripts: document.getElementById("script-list"),
  evidence: document.getElementById("evidence"),
  codePath: document.getElementById("code-path"),
  codeActions: document.getElementById("code-actions"),
  codePreview: document.getElementById("code-preview"),
};

mermaid.initialize({
  startOnLoad: false,
  securityLevel: "loose",
  theme: "base",
  flowchart: { htmlLabels: true, curve: "basis", nodeSpacing: 55, rankSpacing: 70 },
  themeVariables: {
    primaryColor: "#fff8e8",
    primaryTextColor: "#1d232d",
    primaryBorderColor: "#a56a22",
    lineColor: "#6f7785",
    secondaryColor: "#e8f7f5",
    tertiaryColor: "#f4f6fa",
    fontFamily: "Segoe UI, Noto Sans KR, Arial",
    fontSize: "16px",
  },
});


function getCase(id) {
  return cases.find((item) => item.id === id) || null;
}

// 파트 번호는 게임 흐름 순서다(README의 파트 표와 같은 순서).
function casePartLabel(item) {
  return `파트 ${cases.indexOf(item) + 1} · ${item.step}`;
}

function renderCaseCards() {
  els.caseCards.innerHTML = cases.map((item) => `
    <article class="case-card">
      <p class="case-number">${escapeHtml(casePartLabel(item))}<span>${stagesOfCase(item.id).map((stage) => escapeHtml(stageLabel(stage))).join(" · ")}</span></p>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.card)}</p>
      <button type="button" class="case-open" data-case-id="${escapeHtml(item.id)}">파트 읽기 →</button>
    </article>
  `).join("");

  els.caseCards.querySelectorAll("[data-case-id]").forEach((button) => {
    button.addEventListener("click", () => selectCase(button.dataset.caseId));
  });
}

// 파트 화면은 읽기 흐름 5~6단계 순서다: 기획 → 구현 → 문제와 판단 → 결과, 그 아래 이 파트의 코드.
function renderCaseDetail(item) {
  if (!item) {
    els.caseDetail.hidden = true;
    els.caseDetail.innerHTML = "";
    return;
  }

  const problems = item.problems.map((entry) => `
    <li>
      <p class="case-problem"><strong>${entry.expected ? "예상한 문제" : "문제"}</strong>${escapeHtml(entry.problem)}</p>
      ${entry.judgment ? `<p class="case-judgment"><strong>판단</strong>${escapeHtml(entry.judgment)}</p>` : ""}
      <p class="case-solution"><strong>해결</strong>${escapeHtml(entry.solution)}</p>
    </li>
  `).join("");
  const flow = item.structure.map((step, index) => `
    <li><span>${String(index + 1).padStart(2, "0")}</span>${escapeHtml(step)}</li>
  `).join("");

  const heroItem = item.heroMedia ? evidence[item.heroMedia] : null;
  // 정지 이미지는 재생 표시 없이 자르지 않고 보여 준다.
  const heroIsStill = heroItem && !mediaOf(heroItem).video;
  const resultMedia = heroItem
    ? `<button type="button" class="case-hero-media${heroIsStill ? " is-still" : ""}" data-hero-media aria-label="${heroIsStill ? "결과 화면 크게 보기" : "결과 영상 재생"}: ${escapeHtml(heroItem.caption)}">
        <img src="${escapeHtml(mediaOf(heroItem).poster)}" alt="">
        <span class="play-badge" aria-hidden="true">${heroIsStill ? "크게 보기" : "▶ 재생"}</span>
        <span class="case-hero-caption">${escapeHtml(heroItem.caption)}</span>
      </button>`
    : "";
  const stat = item.heroStat
    ? `<div class="case-hero-stat">
        <strong>${escapeHtml(item.heroStat.value)}</strong>
        <span>${escapeHtml(item.heroStat.label)}</span>
        <small>${escapeHtml(item.heroStat.note)}</small>
      </div>`
    : "";
  const nextCase = cases[cases.indexOf(item) + 1] || null;
  const nextLink = nextCase
    ? `<button type="button" class="case-open" data-case-next="${escapeHtml(nextCase.id)}">다음 파트 · ${escapeHtml(nextCase.step)} →</button>`
    : `<button type="button" class="case-open" data-case-list>기획 지도로 →</button>`;

  els.caseDetail.hidden = false;
  els.caseDetail.innerHTML = `
    <header class="case-detail-head">
      <div>
        <p class="case-number">${escapeHtml(projectName.toUpperCase())} · ${escapeHtml(casePartLabel(item))}</p>
        <h2>${escapeHtml(item.title)}</h2>
        <p class="case-scope"><strong>이 파트에서 직접 만든 것</strong>${escapeHtml(item.scope)}</p>
        <div class="case-stages"><span>지도에서의 자리</span>${stagesOfCase(item.id).map((stage) => `<button type="button" class="map-chip" data-stage="${stage.id}">${escapeHtml(stageLabel(stage))}</button>`).join("")}</div>
      </div>
      <button type="button" class="case-back" data-case-list>기획 지도로</button>
    </header>
    <div class="case-story-grid">
      <article class="is-wide"><h3>1 기획 — 이렇게 만들면 재밌겠다고 생각했다</h3><p>${escapeHtml(item.intent)}</p><p>${escapeHtml(item.design)}</p></article>
      <article class="is-wide"><h3>2 구현 — 그 기획을 이렇게 만들었다</h3><p>${escapeHtml(item.build)}</p></article>
      <article class="is-wide"><h3>3 문제와 판단 — 원하는 재미를 위해 이렇게 풀었다</h3><ol class="case-problems">${problems}</ol></article>
    </div>
    <section class="case-result${resultMedia ? "" : " is-text-only"}">
      <div class="case-result-text">
        <h3>4 결과 — 플레이에서 보이는 것</h3>
        <p>${escapeHtml(item.play)}</p>
        <p class="case-result-limit"><strong>데모에서 남은 한계</strong>${escapeHtml(item.feedback)}</p>
      </div>
      ${resultMedia}
    </section>
    <nav class="case-next" aria-label="이어서 읽기">${nextLink}</nav>
    <section class="case-code-intro">
      <p class="eyebrow">이 파트의 코드</p>
      <section class="case-flow"><h3>구현 흐름 (코드 기준)</h3><ol>${flow}</ol></section>
      <section class="case-implementation"><h3>구현과 근거</h3><p>${escapeHtml(item.implementation)}</p><h3>확인 방법</h3><p>${escapeHtml(item.evidence)}</p>${stat}</section>
      <div class="case-actions"><button class="case-cta" type="button" data-case-node="${escapeHtml(item.nodeId)}">구조 다이어그램과 코드 보기 <span aria-hidden="true">↓</span></button></div>
    </section>
  `;

  els.caseDetail.querySelectorAll("[data-case-list]").forEach((button) => {
    button.addEventListener("click", () => setAppView("cases"));
  });
  els.caseDetail.querySelectorAll("[data-stage]").forEach((button) => {
    button.addEventListener("click", () => openStage(button.dataset.stage));
  });
  const heroButton = els.caseDetail.querySelector("[data-hero-media]");
  if (heroButton) heroButton.addEventListener("click", () => openMedia(heroItem));
  const nextButton = els.caseDetail.querySelector("[data-case-next]");
  if (nextButton) nextButton.addEventListener("click", () => {
    selectCase(nextButton.dataset.caseNext);
    window.scrollTo({ top: 0 });
  });
  els.caseDetail.querySelector("[data-case-node]").addEventListener("click", () => {
    document.getElementById("graph-wrap").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function updateAppNavigation(view) {
  document.querySelectorAll("[data-app-view]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.appView === view);
  });
}

// 화면 전환은 주소를 쌓아 브라우저 뒤로 가기가 직전 화면(파트)으로 돌아오게 한다.
function writeHash(hash) {
  if (window.location.hash === hash) return;
  history.pushState(null, "", hash);
}

function resetScroll() {
  window.scrollTo({ top: 0 });
  const main = document.querySelector(".main-panel");
  if (main) main.scrollTop = 0;
}

function setAppView(view, options = {}) {
  currentCaseId = null;
  currentView = view;
  els.layout.classList.remove("case-mode");
  renderCaseDetail(null);
  els.caseHub.hidden = view !== "cases";
  els.stageView.hidden = view !== "stage";
  els.layout.hidden = view !== "code";
  updateAppNavigation(view === "stage" ? "cases" : view);
  renderAppendixBar();
  renderTree();
  if (view === "cases") renderPlanHome();
  if (view === "stage") renderStage();
  // 전체 코드는 항상 전체 구조에서 시작한다. 지도에서 특정 코드로 갈 때만 resetNode:false.
  if (view === "code" && options.resetNode !== false) {
    navStack.length = 0;
    selectNode("overview", { pushHistory: false, preserveScroll: false, preserveCase: true, updateHash: false });
  }
  if (options.updateHash !== false) writeHash({ cases: homeHash(), stage: stageHash() }[view] || `#${view}`);
  resetScroll();
}

function selectCase(id, options = {}) {
  const item = getCase(id);
  if (!item) return;
  currentCaseId = item.id;
  lastPlace = { kind: "case", id: item.id };
  currentView = "case";
  els.layout.classList.add("case-mode");
  els.caseHub.hidden = true;
  els.layout.hidden = false;
  els.stageView.hidden = true;
  updateAppNavigation("cases");
  renderCaseDetail(item);
  renderAppendixBar();
  renderTree();
  if (options.updateHash !== false) writeHash(`#case=${encodeURIComponent(item.id)}`);
  resetScroll();
  selectNode(item.nodeId, { pushHistory: false, preserveScroll: false, preserveCase: true });
}

// 전체 코드 화면 맨 위 막대: 지금 위치와, 보던 단계나 파트로 돌아가는 길.
function renderAppendixBar() {
  els.appendixBar.hidden = currentView !== "code";
  if (els.appendixBar.hidden) {
    els.appendixBar.innerHTML = "";
    return;
  }
  const stage = lastPlace && lastPlace.kind === "stage" ? planStage(lastPlace.id) : null;
  const story = lastPlace && lastPlace.kind === "case" ? getCase(lastPlace.id) : null;
  const label = stage ? stageLabel(stage) : story ? casePartLabel(story) : "기획 지도";
  const parts = planPlacesOf(currentNodeId);
  els.appendixBar.innerHTML = `
    <div class="appendix-where"><span>부록</span><strong>전체 코드</strong></div>
    <button type="button" class="appendix-back">← ${escapeHtml(label)}</button>
    ${parts.length ? `<div class="appendix-plan"><span>이 코드가 맡은 기획</span>${parts.map(({ stage: at, part }) => `<button type="button" class="map-chip is-${part.owner}" data-place="${at ? `${at.id}/${part.id}` : ""}">${escapeHtml(at ? `${stageLabel(at)} › ${part.title}` : `모든 단계의 기반 › ${part.title}`)}</button>`).join("")}</div>` : ""}`;
  els.appendixBar.querySelectorAll("[data-place]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.place) openStage(...button.dataset.place.split("/"));
    else {
      planState.showBase = true;
      setAppView("cases");
      document.getElementById("plan-base").scrollIntoView();
    }
  }));
  els.appendixBar.querySelector(".appendix-back").addEventListener("click", () => {
    if (stage) openStage(stage.id, planState.part);
    else if (story) selectCase(story.id);
    else setAppView("cases");
  });
}

function renderTree() {
  els.tree.innerHTML = "";
  const query = treeSearchQuery.trim().toLocaleLowerCase("ko-KR");
  let visibleItemCount = 0;

  const addHeading = (text) => {
    const heading = document.createElement("h3");
    heading.className = "tree-section-title";
    heading.textContent = text;
    els.tree.appendChild(heading);
  };
  const addItem = (text, onClick, active, counts = true) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tree-item";
    button.textContent = text;
    if (active) {
      button.classList.add("active");
      button.setAttribute("aria-current", "true");
    }
    button.addEventListener("click", onClick);
    els.tree.appendChild(button);
    if (counts) visibleItemCount += 1;
  };

  // 위: 기획 지도와 직접 만든 파트. 아래: 부록. 전체 코드 트리는 부록 화면에서만 펼친다.
  addItem("← 기획 지도", () => setAppView("cases"), false, false);
  addHeading("직접 만든 파트");
  cases
    .filter((item) => !query || `${item.step} ${item.title}`.toLocaleLowerCase("ko-KR").includes(query))
    .forEach((item) => addItem(casePartLabel(item), () => selectCase(item.id), item.id === currentCaseId));

  addHeading("부록");
  if (currentView !== "code") {
    addItem("전체 코드", () => setAppView("code"), false, false);
    finishTree();
    return;
  }
  addHeading("부록 · 전체 코드");

  treeGroups.forEach((group) => {
    const groupMatches = group.title.toLocaleLowerCase("ko-KR").includes(query);
    const visibleIds = group.ids.filter((id) => {
      const node = nodes[id];
      if (!node) return false;
      return !query || groupMatches || node.title.toLocaleLowerCase("ko-KR").includes(query);
    });

    if (visibleIds.length === 0) return;

    const wrapper = document.createElement("div");
    wrapper.className = "tree-group";
    const title = document.createElement("button");
    title.type = "button";
    title.className = "tree-title";
    title.textContent = group.title;
    title.setAttribute("aria-label", group.title);
    const isExpanded = Boolean(query) || expandedTreeGroups.has(group.title);
    title.setAttribute("aria-expanded", String(isExpanded));
    wrapper.appendChild(title);

    const items = document.createElement("div");
    items.className = "tree-group-items";
    items.hidden = !isExpanded;

    title.addEventListener("click", () => {
      if (expandedTreeGroups.has(group.title)) {
        expandedTreeGroups.delete(group.title);
      } else {
        expandedTreeGroups.add(group.title);
      }
      renderTree();
    });

    visibleIds.forEach((id) => {
      const node = nodes[id];
      const button = document.createElement("button");
      button.type = "button";
      button.className = `tree-item ${node.kind === "class" ? "child" : ""}`;
      button.dataset.id = id;
      button.textContent = codeOwnerTag[node.owner] ? `${node.title} · ${codeOwnerTag[node.owner].tree}` : node.title;
      button.addEventListener("click", () => selectNode(id));
      if (id === currentNodeId) button.classList.add("active");
      items.appendChild(button);
      visibleItemCount += 1;
    });

    wrapper.appendChild(items);
    els.tree.appendChild(wrapper);
  });

  finishTree();

  function finishTree() {
    if (visibleItemCount > 0) return;
    const empty = document.createElement("p");
    empty.className = "tree-empty";
    empty.textContent = "일치하는 파트나 코드가 없습니다.";
    els.tree.appendChild(empty);
  }
}

async function selectNode(id, options = {}) {
  const node = nodes[id];
  if (!node) return;
  if (!options.preserveCase) {
    const leavingCase = Boolean(currentCaseId);
    currentCaseId = null;
    els.layout.classList.remove("case-mode");
    renderCaseDetail(null);
    if (leavingCase) {
      currentView = "code";
      updateAppNavigation("code");
      renderAppendixBar();
      renderTree();
    }
  }
  const scrollState = captureScrollState();
  const shouldPushHistory = options.pushHistory !== false && currentNodeId && currentNodeId !== id;
  if (shouldPushHistory) navStack.push(currentNodeId);
  currentNodeId = id;
  updateBackButton();
  if (currentView === "code") {
    const group = treeGroups.find((item) => item.ids.includes(id));
    if (group && !expandedTreeGroups.has(group.title)) {
      expandedTreeGroups.add(group.title);
      renderTree();
    }
    renderAppendixBar();
    if (options.updateHash !== false) writeHash(id === "overview" ? "#code" : `#code=${id}`);
  }
  document.querySelectorAll(".tree-item[data-id]").forEach((item) => item.classList.toggle("active", item.dataset.id === id));
  els.title.textContent = node.title;
  els.summary.textContent = codeOwnerTag[node.owner] ? `${codeOwnerTag[node.owner].summary} · ${node.summary || ""}` : node.summary || "";
  els.intent.textContent = node.intent || "";
  els.issue.textContent = node.issue || "";
  els.final.textContent = node.final || "";
  els.next.textContent = node.next || "";
  [els.intent, els.issue, els.final, els.next].forEach((text) => { text.closest(".detail-card").hidden = !text.textContent; });
  renderScripts(node);
  renderMembers(node);
  renderEvidence(node);
  await renderGraph(node);
  if (node.code && node.code.length) {
    await loadCode(node.code[0], node.code[0].focus);
  } else {
    currentCodeFiles = [];
    els.codePath.textContent = "";
    els.codeActions.innerHTML = "";
    els.codePreview.innerHTML = "<code>이 노드는 구조 설명 중심입니다. 핵심 스크립트에서 클래스를 선택하면 코드가 표시됩니다.</code>";
  }
  if (options.preserveScroll !== false) restoreScrollState(scrollState);
}


function renderScripts(node) {
  els.scripts.innerHTML = "";
  (node.classes || []).forEach((id) => {
    const target = nodes[id];
    if (!target) return;
    const card = document.createElement("article");
    card.className = "script-card";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = target.title;
    button.addEventListener("click", () => selectNode(id));
    const desc = document.createElement("p");
    desc.textContent = target.summary || "핵심 스크립트";
    card.append(button, desc);
    els.scripts.appendChild(card);
  });
}

function renderMembers(node) {
  const section = document.getElementById("member-section");
  const list = document.getElementById("member-list");
  const members = node.members || [];
  section.hidden = members.length === 0;
  list.innerHTML = members.map((member) => {
    const isMethod = member.sig.includes("(");
    return `<tr>
      <th scope="row"><button type="button" class="member-jump" data-member="${escapeHtml(memberName(member.sig))}">${isMethod ? "함수" : "필드"} · <code>${escapeHtml(member.sig.replace(/^[+\-#~]/, ""))}</code></button></th>
      <td>${escapeHtml(member.desc || "")}</td>
    </tr>`;
  }).join("");
  list.querySelectorAll("[data-member]").forEach((button) => {
    button.addEventListener("click", () => jumpToMethod(button.dataset.member));
  });
}

function renderEvidence(node) {
  els.evidence.innerHTML = "";
  // 사례 화면에서는 맨 위 대표 영상을 아래 목록에서 빼서 같은 화면이 두 번 나오지 않게 한다.
  const activeCase = currentCaseId ? getCase(currentCaseId) : null;
  const heroItem = activeCase && activeCase.heroMedia ? evidence[activeCase.heroMedia] : null;
  const items = (node.evidence || []).filter((item) => item !== heroItem);
  els.evidenceSection.querySelector("h2").textContent = activeCase ? "추가 실행 화면" : "실행 화면";
  els.evidenceSection.hidden = items.length === 0;
  items.forEach((item) => {
    const media = mediaOf(item);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "evidence-item";
    button.innerHTML = `<img src="${escapeHtml(media.poster)}" alt="" loading="lazy">${media.video ? '<span class="play-badge" aria-hidden="true">▶</span>' : ""}<span>${escapeHtml(item.caption)}</span>`;
    button.addEventListener("click", () => openMedia(item));
    els.evidence.appendChild(button);
  });
}

async function renderGraph(node) {
  els.graph.className = "mermaid";
  els.graph.removeAttribute("data-processed");
  els.graph.textContent = node.graph || "flowchart TD\nempty[No graph]";
  try {
    await mermaid.run({ nodes: [els.graph] });
    captureGraphBaseSize();
    applyGraphScale();
    attachGraphClicks(node);
  } catch (err) {
    renderGraphFallback(node);
  }
}

function renderGraphFallback(node) {
  const classButtons = (node.classes || []).map((id) => {
    const target = nodes[id];
    if (!target) return "";
    return `<button type="button" data-node-id="${escapeHtml(id)}">${escapeHtml(target.title)}</button>`;
  }).join("");
  els.graph.className = "graph-fallback";
  els.graph.innerHTML = `
    <p class="graph-fallback-kicker">STRUCTURE SUMMARY</p>
    <strong>${escapeHtml(node.title)}</strong>
    <p>${escapeHtml(node.summary || "")}</p>
    <div class="graph-fallback-nodes">${classButtons || "<span>이 노드에는 연결된 클래스가 없습니다.</span>"}</div>
    <p class="graph-fallback-note">그래프 라이브러리를 불러올 수 없는 환경에서도, 관련 클래스와 코드 탐색은 계속 사용할 수 있습니다.</p>
  `;
  els.graph.querySelectorAll("[data-node-id]").forEach((button) => {
    button.addEventListener("click", () => selectNode(button.dataset.nodeId));
  });
}

function attachGraphClicks(node) {
  const labels = new Map();
  Object.entries(nodes).forEach(([id, item]) => labels.set(normalizeLabel(item.title), id));
  (node.classes || []).forEach((id) => {
    if (nodes[id]) labels.set(normalizeLabel(nodes[id].title), id);
  });

  els.graph.querySelectorAll("g.node, g.classGroup").forEach((group) => {
    const label = normalizeLabel(group.textContent || "");
    const target = labels.get(label);
    if (!target) return;
    group.classList.add("graph-clickable");
    group.addEventListener("click", () => selectNode(target));
  });

  const currentMethods = collectCurrentMethods();
  els.graph.querySelectorAll("text, span").forEach((textNode) => {
    const label = textNode.textContent || "";
    const method = currentMethods.find((name) => label.includes(name));
    if (!method) return;
    const clickable = textNode.closest("g") || textNode;
    clickable.classList.add("graph-method-clickable");
    clickable.addEventListener("click", (event) => {
      event.stopPropagation();
      jumpToMethod(method);
    });
  });
}

function normalizeLabel(value) {
  return value
    .replace(/[+#+\-()[\]{}:,]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\s*&\s*/g, " ")
    .replace(/\s*\/\s*/g, " ");
}

function collectCurrentMethods() {
  const node = nodes[currentNodeId];
  const methods = [];
  (node?.code || []).forEach((file) => methods.push(...(file.methods || [])));
  (node?.members || []).forEach((member) => {
    if (member.sig.includes("(")) methods.push(memberName(member.sig));
  });
  return [...new Set(methods)];
}

async function loadCode(file, focus) {
  currentCodeFiles = [file];
  els.codePath.innerHTML = `<a href="${repoBase}${sourceBase}${file.path}" target="_blank" rel="noreferrer">${sourceBase}${file.path}</a>`;
  els.codeActions.innerHTML = "";
  // 노드에 파일이 여러 개면 모든 파일의 함수 버튼을 보여 주고, 누르면 그 함수가 정의된 파일로 이동한다.
  const node = nodes[currentNodeId];
  const files = node?.code?.length ? node.code : [file];
  [...new Set(files.flatMap((item) => item.methods || []))].forEach((method) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = method;
    button.addEventListener("click", () => jumpToMethod(method));
    els.codeActions.appendChild(button);
  });

  const source = await getSource(file.path);
  renderSource(source, focus);
}

async function getSource(path) {
  try {
    const response = await fetch(sourceBase + path);
    if (response.ok) return response.text();
  } catch (err) {
    // 불러오지 못하면 아래 안내를 보여 준다.
  }
  return `// 코드 스냅샷을 불러오지 못했습니다.\n// Expected: ${sourceBase}${path}`;
}

function renderSource(source, focus) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const focusLine = findLine(lines, focus);
  els.codePreview.innerHTML = lines.map((line, index) => {
    const lineNo = index + 1;
    const hit = focusLine && Math.abs(lineNo - focusLine) <= 1 ? " hit" : "";
    return `<div class="code-line${hit}" data-line="${lineNo}"><span class="line-no">${lineNo}</span><code>${highlight(line)}</code></div>`;
  }).join("");
  if (focusLine) scrollToLine(focusLine);
}

// 현재 노드의 파일 중 그 이름을 "선언"한 파일을 먼저 찾고, 없으면 이름이 나오는 파일을 연다.
async function jumpToMethod(method) {
  const node = nodes[currentNodeId];
  const files = node?.code?.length ? node.code : currentCodeFiles;
  if (!files.length) return;
  let target = null;
  let fallback = null;
  for (const file of files) {
    const lines = (await getSource(file.path)).replace(/\r\n/g, "\n").split("\n");
    if (findDeclarationIndex(lines, method) >= 0) { target = file; break; }
    if (!fallback && findLine(lines, method) > 0) fallback = file;
  }
  const file = target || fallback || currentCodeFiles[0] || files[0];
  if (file !== currentCodeFiles[0]) {
    await loadCode(file, method);
    return;
  }
  renderSource(await getSource(file.path), method);
}

function memberName(sig) {
  return sig.replace(/^[+\-#~]/, "").replace(/\(.*$/, "").trim().split(/\s+/).pop();
}

// 이름의 선언 행(메서드·생성자·속성·필드·이벤트·타입). 호출부·주석·return 문은 제외한다.
function findDeclarationIndex(lines, name) {
  const n = escapeRegExp(name);
  const typeDecl = new RegExp(`\\b(class|struct|interface|enum|record)\\s+${n}\\b`);
  const memberDecl = new RegExp(`^(\\[[^\\]]*\\]\\s*)*([\\w<>\\[\\],.?]+\\s+)+_?${n}\\s*(<[^>]*>)?\\s*(\\(|\\{|=>|;|=(?!=))`);
  const eventDecl = new RegExp(`\\bevent\\s+[\\w<>.,\\s]+\\s${n}\\b`);
  return lines.findIndex((line) => {
    const t = line.trim();
    if (!t || /^(\/\/|\*|\/\*)/.test(t)) return false;
    if (/^(return|if|else|var|await|new|throw|yield|case|using|foreach|for|while|switch)\b/.test(t)) return false;
    return typeDecl.test(t) || eventDecl.test(t) || memberDecl.test(t);
  });
}

// 이동할 행: 선언 행을 우선하고, 없으면 이름이 처음 나오는 행, 그것도 없으면 0(이동 안 함).
function findLine(lines, needle) {
  if (!needle) return 1;
  const declaration = findDeclarationIndex(lines, needle);
  if (declaration >= 0) return declaration + 1;
  const pattern = new RegExp(`\\b_?${escapeRegExp(needle)}\\b`);
  const index = lines.findIndex((line) => pattern.test(line));
  return index >= 0 ? index + 1 : 0;
}

function scrollToLine(lineNo) {
  requestAnimationFrame(() => {
    const line = els.codePreview.querySelector(`[data-line="${lineNo}"]`);
    if (!line) return;
    const targetTop = line.offsetTop - els.codePreview.clientHeight * 0.45;
    els.codePreview.scrollTop = Math.max(0, targetTop);
  });
}

function highlight(line) {
  let escaped = escapeHtml(line);
  if (/^\s*\/\//.test(line)) return `<span class="com">${escaped}</span>`;
  escaped = escaped.replace(/"([^"\\]|\\.)*"/g, (match) => `<span class="str">${match}</span>`);
  escaped = escaped.replace(/\b(public|private|protected|internal|static|readonly|override|virtual|sealed|class|struct|interface|enum|void|bool|int|float|string|var|return|if|else|for|foreach|while|switch|case|break|continue|new|using|namespace|async|await|ref|out|in)\b/g, '<span class="kw">$1</span>');
  escaped = escaped.replace(/\b(Vector2|Vector3|Quaternion|Transform|GameObject|List|Dictionary|HashSet)\b/g, '<span class="type">$1</span>');
  return escaped;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function captureScrollState() {
  const main = document.querySelector(".main-panel");
  return {
    windowX: window.scrollX,
    windowY: window.scrollY,
    mainTop: main ? main.scrollTop : 0,
    mainLeft: main ? main.scrollLeft : 0,
    graphTop: els.graphWrap ? els.graphWrap.scrollTop : 0,
    graphLeft: els.graphWrap ? els.graphWrap.scrollLeft : 0,
  };
}

function restoreScrollState(state) {
  requestAnimationFrame(() => {
    const main = document.querySelector(".main-panel");
    if (main) {
      main.scrollTop = state.mainTop;
      main.scrollLeft = state.mainLeft;
    }
    if (els.graphWrap) {
      els.graphWrap.scrollTop = state.graphTop;
      els.graphWrap.scrollLeft = state.graphLeft;
    }
    window.scrollTo(state.windowX, state.windowY);
  });
}

function openMedia(item) {
  const modal = document.getElementById("media-modal");
  const media = mediaOf(item);
  const image = document.getElementById("modal-image");
  const video = document.getElementById("modal-video");
  image.hidden = Boolean(media.video);
  video.hidden = !media.video;
  if (media.video) {
    video.poster = media.poster;
    video.src = media.video;
    video.play().catch(() => {});
  } else {
    image.src = item.src;
  }
  document.getElementById("modal-caption").textContent = item.caption;
  modal.showModal();
}

function captureGraphBaseSize() {
  const svg = els.graph.querySelector("svg");
  if (!svg) return;
  const viewBox = svg.viewBox && svg.viewBox.baseVal;
  const width = viewBox && viewBox.width ? viewBox.width : parseFloat(svg.getAttribute("width")) || svg.getBoundingClientRect().width || 760;
  const height = viewBox && viewBox.height ? viewBox.height : parseFloat(svg.getAttribute("height")) || svg.getBoundingClientRect().height || 420;
  graphBaseSize = { width: Math.max(width, 320), height: Math.max(height, 220) };
}

function applyGraphScale() {
  const svg = els.graph.querySelector("svg");
  if (svg) {
    svg.style.width = `${graphBaseSize.width * graphScale}px`;
    svg.style.height = `${graphBaseSize.height * graphScale}px`;
  }
  els.graph.style.width = `${graphBaseSize.width * graphScale}px`;
  els.graph.style.height = `${graphBaseSize.height * graphScale}px`;
  document.getElementById("zoom-reset").textContent = `${Math.round(graphScale * 100)}%`;
}

function setGraphScale(next) {
  graphScale = Math.max(0.55, Math.min(2.4, next));
  applyGraphScale();
}

document.getElementById("zoom-out").addEventListener("click", () => setGraphScale(graphScale - 0.15));
document.getElementById("zoom-in").addEventListener("click", () => setGraphScale(graphScale + 0.15));
document.getElementById("zoom-reset").addEventListener("click", () => setGraphScale(1));
els.graphWrap.addEventListener("wheel", (event) => {
  if (!event.ctrlKey && !event.shiftKey) return;
  event.preventDefault();
  setGraphScale(graphScale + (event.deltaY < 0 ? 0.12 : -0.12));
}, { passive: false });

function updateBackButton() {
  const button = document.getElementById("nav-back");
  if (!button) return;
  button.disabled = navStack.length === 0;
}

document.getElementById("nav-back").addEventListener("click", () => {
  const previous = navStack.pop();
  if (previous) selectNode(previous, { pushHistory: false });
  updateBackButton();
});

document.getElementById("theme-toggle").addEventListener("click", () => {
  const enabled = document.body.classList.toggle("dark-theme");
  document.getElementById("theme-toggle").textContent = enabled ? "밝게" : "어둡게";
});

document.getElementById("modal-close").addEventListener("click", () => document.getElementById("media-modal").close());
document.getElementById("media-modal").addEventListener("close", () => {
  const video = document.getElementById("modal-video");
  video.pause();
  video.removeAttribute("src");
  video.load();
});

els.treeSearch.addEventListener("input", (event) => {
  treeSearchQuery = event.target.value;
  renderTree();
});

const defaultCodePanelWidth = 460;

function setCodePanelWidth(width) {
  const maximum = Math.min(820, window.innerWidth * 0.62);
  const nextWidth = Math.max(320, Math.min(maximum, width));
  els.layout.style.setProperty("--code-panel-width", `${Math.round(nextWidth)}px`);
  els.codeResizer.setAttribute("aria-valuenow", String(Math.round(nextWidth)));
}

els.codeResizer.addEventListener("pointerdown", (event) => {
  if (!window.matchMedia("(min-width: 1281px)").matches) return;
  els.layout.classList.add("is-resizing");
  els.codeResizer.setPointerCapture(event.pointerId);
});

els.codeResizer.addEventListener("pointermove", (event) => {
  if (!els.layout.classList.contains("is-resizing")) return;
  setCodePanelWidth(window.innerWidth - event.clientX);
});

function finishCodePanelResize(event) {
  if (!els.layout.classList.contains("is-resizing")) return;
  els.layout.classList.remove("is-resizing");
  if (els.codeResizer.hasPointerCapture(event.pointerId)) {
    els.codeResizer.releasePointerCapture(event.pointerId);
  }
}

els.codeResizer.addEventListener("pointerup", finishCodePanelResize);
els.codeResizer.addEventListener("pointercancel", finishCodePanelResize);
els.codeResizer.addEventListener("dblclick", () => setCodePanelWidth(defaultCodePanelWidth));
els.codeResizer.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home") return;
  event.preventDefault();
  if (event.key === "Home") {
    setCodePanelWidth(defaultCodePanelWidth);
    return;
  }
  const current = parseFloat(getComputedStyle(els.layout).getPropertyValue("--code-panel-width")) || defaultCodePanelWidth;
  setCodePanelWidth(current + (event.key === "ArrowLeft" ? 24 : -24));
});

setCodePanelWidth(defaultCodePanelWidth);

window.selectNode = selectNode;
document.querySelectorAll("[data-app-view]").forEach((button) => {
  button.addEventListener("click", () => setAppView(button.dataset.appView));
});

function openInitialView() {
  const hash = decodeURIComponent(window.location.hash || "");
  const caseMatch = hash.match(/^#case=(.+)$/);
  if (caseMatch && getCase(caseMatch[1])) {
    selectCase(caseMatch[1], { updateHash: false });
    return;
  }
  if (openPlanHash(hash)) return;
  const codeMatch = hash.match(/^#code=(.+)$/);
  if (codeMatch && nodes[codeMatch[1]]) {
    setAppView("code", { resetNode: false, updateHash: false });
    selectNode(codeMatch[1], { pushHistory: false, preserveScroll: false, updateHash: false });
    return;
  }
  if (hash.startsWith("#code")) {
    setAppView("code", { updateHash: false });
    return;
  }
  planState.onlyMine = false;
  setAppView("cases", { updateHash: false });
}

renderCaseCards();
putMedia(document.getElementById("hub-media"), evidence.zoneCulling);
renderTree();
if (window.location.hash.startsWith("#case=")) openInitialView();
else selectNode("overview", { pushHistory: false, preserveScroll: false, preserveCase: true }).then(openInitialView);
window.addEventListener("popstate", openInitialView);
