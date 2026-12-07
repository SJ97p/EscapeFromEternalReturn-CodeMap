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
    title: "런타임 시스템 구조",
    summary:
      "씬, UI, 제작, 아이템 컨테이너, 저장/로드, 지역 최적화를 공통 규격과 데이터 흐름으로 연결한 런타임 아키텍처입니다.",
    intent:
      "개별 기능보다 기능들이 서로 안정적으로 연결되는 구조를 만드는 데 초점을 두었습니다. 씬 전환, UI 호출, 아이템 이동, 저장/로드, 지역 활성화가 각자 따로 움직이면 변경 범위가 커지기 때문에 공통 규격과 중앙 진입점을 먼저 정의했습니다.",
    decision:
      "기존 인벤토리와 UI 구조는 특정 패널에 강하게 맞춰져 있어 창고, 루팅창, 장비창, 제작대까지 확장하기 어려웠습니다. 그래서 SceneController, UIPanelId, IItemContainer, StorageRepository, RegionGraph/ZoneController처럼 각 시스템의 경계를 명확히 나누었습니다.",
    final:
      "UML에서 각 시스템 노드를 클릭하면 설계 의도와 결과 증거, 관련 클래스, 실제 GitHub 코드로 이어집니다. 코드 자체보다 구조를 먼저 이해하고 세부 구현으로 들어갈 수 있도록 구성했습니다.",
    next:
      "다음 개선에서는 이동 정책의 Policy 분리, 제작 레시피 검증, Zone 이벤트 구독 구조 강화처럼 현재 구조의 확장 지점을 더 명확히 분리할 수 있습니다.",
    classes: [
      "SceneController",
      "NewUIManager",
      "CraftTreeBuilder",
      "IItemContainer",
      "UIItemMoveManager",
      "StorageRepository",
      "ZoneController",
      "PlayerRegionTracker",
    ],
    evidence: [evidence.sceneLifecycle, evidence.itemContainer, evidence.zoneCpu],
    graph: `flowchart TD
      scene["씬 생명주기"]
      ui["UI 레지스트리"]
      crafting["재귀 제작 트리"]
      item["아이템 컨테이너 트랜잭션"]
      persistence["SQLite 저장·불러오기"]
      zone["지역 기반 Zone 컬링"]
      zoneapi["Zone 상태 API"]

      scene --> ui
      ui --> crafting
      ui --> item
      crafting --> item
      item --> persistence
      zone --> zoneapi
      zone --> item

      click scene call selectNode("scene-ui-lifecycle")
      click ui call selectNode("scene-ui-lifecycle")
      click crafting call selectNode("recursive-crafting-tree")
      click item call selectNode("item-container-transaction")
      click persistence call selectNode("storage-persistence")
      click zone call selectNode("zone-culling")
      click zoneapi call selectNode("zone-state-api")`,
  }),

  "scene-ui-lifecycle": system({
    title: "씬 생명주기·UI 레지스트리",
    summary:
      "모든 씬은 SceneController 라이프사이클을 따르고, UI 패널은 UIPanelId 기반 레지스트리로 등록/조회/제어됩니다.",
    intent:
      "처음부터 각 씬이 공통 라이프사이클을 따르도록 요구사항을 정리했습니다. 씬 이동 요청을 GameSceneManager라는 싱글톤 중앙 객체에서 처리하고, SceneEnterContext로 저장 슬롯과 캐릭터 관련 데이터를 다음 씬에 전달하는 구조를 의도했습니다.",
    decision:
      "기존 UI는 패널을 직접 참조하고 각 함수를 직접 호출하는 방식이었고, 인벤토리 하나에 강하게 맞춰져 있었습니다. 창고, 루팅창, 제작대처럼 새 패널이 늘어나면 호출 구조가 쉽게 흩어질 수 있어 UIPanelId 기반 Open/Close/Toggle 규격으로 통일했습니다.",
    final:
      "SceneController는 Exit, Initialize(context), Enter 같은 공통 흐름을 제공하고, NewUIManager는 UIPanelId로 패널을 조회해 동일한 방식으로 상태를 제어합니다. 버튼은 구체 패널을 몰라도 UIPanelId만 전달하면 됩니다.",
    next:
      "씬별 진입 데이터 타입을 더 명확히 분리하면 SceneEnterContext의 Payload 사용을 줄이고, 컴파일 타임에 더 안전한 씬 전환 계약을 만들 수 있습니다.",
    classes: ["SceneController", "GameSceneManager", "SceneEnterContext", "NewUIManager", "UIPanel", "UIPanelButton"],
    evidence: [evidence.sceneLifecycle, evidence.uiRegistry],
    graph: `flowchart TD
      request["씬 전환 요청"]
      manager["GameSceneManager"]
      context["SceneEnterContext"]
      controller["SceneController"]
      ui["NewUIManager"]
      panel["UIPanel / UIPanelId"]
      button["UIPanelButton"]

      request --> manager --> context
      manager --> controller
      button --> ui
      controller --> ui --> panel

      click manager call selectNode("GameSceneManager")
      click context call selectNode("SceneEnterContext")
      click controller call selectNode("SceneController")
      click ui call selectNode("NewUIManager")
      click panel call selectNode("UIPanel")
      click button call selectNode("UIPanelButton")`,
  }),

  "recursive-crafting-tree": system({
    title: "재귀 제작 트리 시스템",
    summary:
      "최상위 아이템부터 최하위 재료까지 ScriptableObject 레시피 기반 재귀 트리로 완성한 뒤 런타임 UI에 출력합니다.",
    intent:
      "최상위 아이템을 눌렀을 때 최하위 재료까지 끊기지 않고 보여주고 싶었습니다. 그래서 UI가 탐색 과정에 개입하지 않고, ScriptableObject 레시피를 따라 데이터 단에서 제작 트리를 먼저 완성한 뒤 UI는 완성된 CraftTreeNode 구조만 출력하도록 책임을 분리했습니다.",
    decision:
      "상위 아이템의 재료도 다시 제작 아이템일 수 있다는 요구사항 때문에 재귀 탐색이 필요했습니다. 트리를 먼저 만든 뒤 화면에 전달하는 방식을 선택해, 제작 규칙과 UI 갱신이 서로 얽히지 않도록 했습니다.",
    final:
      "CraftTreeBuilder는 레시피 데이터를 탐색해 트리 축을 만들고, CraftTreeNode는 각 노드 정보를 담으며, CraftTreeRenderer는 UI 출력만 담당합니다. CraftingService는 외부 요청을 받아 제작 가능 여부와 부족 재료 계산을 제공합니다.",
    next:
      "레시피는 ScriptableObject로 관리했습니다. 현재 범위에서는 순환 레시피 방지나 중복 재료 캐싱까지 구현하지 않았으며, 데이터 규모가 커진다면 순환 검증과 편집 단계 유효성 검사를 추가할 수 있습니다.",
    classes: ["CraftTreeBuilder", "CraftTreeNode", "CraftTreeRenderer", "CraftingService", "CraftingStorageAdapter"],
    evidence: [evidence.craftingTree],
    graph: `flowchart TD
      db["CraftRecipeDatabase"]
      builder["CraftTreeBuilder"]
      node["CraftTreeNode"]
      child["하위 재료"]
      renderer["CraftTreeRenderer"]
      service["CraftingService"]
      adapter["CraftingStorageAdapter"]

      db --> builder --> node --> child
      child --> builder
      node --> renderer
      node --> service --> adapter

      click builder call selectNode("CraftTreeBuilder")
      click node call selectNode("CraftTreeNode")
      click renderer call selectNode("CraftTreeRenderer")
      click service call selectNode("CraftingService")
      click adapter call selectNode("CraftingStorageAdapter")`,
  }),

  "item-container-transaction": system({
    title: "아이템 컨테이너 트랜잭션",
    summary:
      "인벤토리, 창고, 장비창, 루팅창을 IItemContainer와 Adapter로 통합하고 UIItemMoveManager가 이동 트랜잭션을 처리합니다.",
    intent:
      "기존에 따로 만들어진 인벤토리·장비창·루팅창에 창고를 붙이려 하자 수정 범위가 너무 넓어졌습니다. 서로 다른 저장소라도 아이템을 보관하고 슬롯을 갱신한다는 공통점은 같다고 판단했습니다.",
    decision:
      "각 컨테이너는 크기와 규칙이 달랐습니다. 장비창은 장비 타입 검증이 필요했고, 창고와 루팅창은 이동 우선순위가 달랐습니다. 그래서 IItemContainer로 CRUD와 Refresh 규격을 정의하고, 각 UI는 Adapter로 자신의 규칙을 공통 인터페이스에 맞추도록 했습니다.",
    final:
      "UIItemMoveManager는 클릭 이동, 드래그 앤 드랍, 스택 병합, 스왑, 자동 루팅, 장비 장착 검증을 중앙에서 처리합니다. 이동은 Try 계열 검증을 거쳐 Commit되며, 완료 후 각 컨테이너 UI가 Refresh됩니다.",
    next:
      "현재 이동 정책과 우선순위가 UIItemMoveManager에 집중되어 있습니다. 다음 개선에서는 이동 정책을 별도 Policy 객체로 분리하고, Undo 또는 명시적인 rollback 구조를 도입해 새 컨테이너 추가 비용을 줄일 수 있습니다.",
    classes: [
      "IItemContainer",
      "InventoryContainerAdapter",
      "StorageContainerAdapter",
      "TargetInventoryContainerAdapter",
      "EquipmentAdapter",
      "UIItemMoveManager",
      "Storage",
      "StorageSlot",
    ],
    evidence: [evidence.itemContainer],
    graph: `flowchart TD
      ui["드래그·클릭"]
      iface["IItemContainer"]
      inv["InventoryContainerAdapter"]
      storageAdapter["StorageContainerAdapter"]
      loot["TargetInventoryContainerAdapter"]
      equip["EquipmentAdapter"]
      move["UIItemMoveManager"]
      validate["검증·병합·교체"]
      commit["변경 적용·화면 갱신"]

      inv --> iface
      storageAdapter --> iface
      loot --> iface
      equip --> iface
      ui --> move --> iface --> validate --> commit

      click iface call selectNode("IItemContainer")
      click inv call selectNode("InventoryContainerAdapter")
      click storageAdapter call selectNode("StorageContainerAdapter")
      click loot call selectNode("TargetInventoryContainerAdapter")
      click equip call selectNode("EquipmentAdapter")
      click move call selectNode("UIItemMoveManager")`,
  }),

  "storage-persistence": system({
    title: "SQLite 저장·불러오기 시스템",
    summary:
      "런타임 Storage 데이터를 저장 시점에 StorageData로 변환하고 SQLite Repository를 통해 세이브 슬롯별로 저장/로드합니다.",
    intent:
      "제작 레시피는 ScriptableObject로 관리하고, 플레이어의 인벤토리·창고·장비 상태만 SQLite 세이브로 저장했습니다. 런타임 Storage와 저장용 StorageData를 분리해 세이브 슬롯 단위로 복원하고자 했습니다.",
    decision:
      "빈 슬롯은 저장하지 않고, 아이템이 존재하는 슬롯의 storageType, saveId, itemId, quantity, x, y를 저장했습니다. DB 접근은 StorageRepository로 모으고, DBLoader는 연결이 끊겼을 때 복구할 수 있는 연결 지점을 담당하도록 했습니다.",
    final:
      "Storage는 런타임 슬롯 모델을 유지하고, 저장 시점에 StorageData DTO로 변환합니다. 저장/로드 이후에는 전체 Storage UI를 Refresh해 화면과 데이터 상태를 다시 맞춥니다.",
    next:
      "현재 저장 구조는 슬롯 좌표와 UI 구조에 어느 정도 의존합니다. 이후에는 저장 정책과 UI 표시 정책을 더 분리하고, 슬롯 크기 변경이나 컨테이너 추가에도 더 유연한 구조로 개선할 수 있습니다.",
    classes: ["Storage", "StorageSlot", "StorageData", "StorageRepository", "StorageItem", "DBLoader", "GameRepositories"],
    evidence: [evidence.itemContainer],
    graph: `flowchart TD
      runtime["런타임 저장 슬롯"]
      export["ExportToStorageData"]
      dto["StorageData"]
      repo["StorageRepository"]
      row["StorageItem SQLite 행"]
      db["DBLoader"]
      save["저장 슬롯"]

      runtime --> export --> dto --> repo --> row
      db --> repo
      save --> repo

      click runtime call selectNode("Storage")
      click dto call selectNode("StorageData")
      click repo call selectNode("StorageRepository")
      click row call selectNode("StorageItem")
      click db call selectNode("DBLoader")`,
  }),

  "zone-culling": system({
    title: "지역 그래프 기반 런타임 활성화",
    summary:
      "PlayerRegionTracker가 감지한 현재 Region과 RegionGraph의 인접 Region만 SetActive로 유지해, 전 지역을 계속 활성 상태로 두지 않도록 관리합니다.",
    intent:
      "맵과 오브젝트 수가 많고 몬스터와 상자 스폰도 존재했기 때문에, 플레이어가 보지 않는 지역까지 항상 활성화하는 구조는 피하고자 했습니다. 광활한 맵을 탐색하는 느낌은 유지하면서 메모리와 Update 비용을 줄이는 것이 목표였습니다.",
    decision:
      "이 시스템은 렌더링 컬링이 아니라 지역 GameObject의 런타임 활성 상태를 관리합니다. RegionGraph를 ScriptableObject 기반 데이터로 두고, PlayerRegionTracker가 플레이어 하단의 바닥 Collider에서 현재 Region을 얻으면 ZoneController가 현재 지역과 인접 지역에만 SetActive를 적용합니다.",
    final:
      "activeRegions는 HashSet으로 관리해 중복을 제거하고 포함 여부 검사를 빠르게 처리합니다. 에디터에서 같은 장면을 비교했을 때 Update CPU 값은 약 4.75ms에서 2.75ms로 감소했습니다. 이는 이 장면에서 구조 변경 전후를 비교한 결과입니다.",
    next:
      "Zone 비활성화 자체는 문제없이 동작했지만, 이후에는 Zone 활성/비활성 이벤트를 두고 몬스터와 상자가 이를 구독하는 방식으로 바꾸면 결합도를 더 낮출 수 있습니다.",
    classes: ["PlayerRegionTracker", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "ZoneController", "Zone", "ZoneState"],
    evidence: [evidence.zoneCulling, evidence.zoneCpu],
    graph: `flowchart TD
      tracker["PlayerRegionTracker"]
      current["현재 지역"]
      regionGraphNode["RegionGraphSO"]
      adjacent["인접 지역"]
      controller["ZoneController"]
      active["활성 Zone 집합"]
      inactive["비활성 Zone"]

      tracker --> current --> controller
      regionGraphNode --> adjacent --> controller
      controller --> active
      controller --> inactive

      click tracker call selectNode("PlayerRegionTracker")
      click regionGraphNode call selectNode("RegionGraph")
      click controller call selectNode("ZoneController")
      click active call selectNode("Zone")`,
  }),

  "zone-state-api": system({
    title: "Zone 상태 관리 API",
    summary:
      "금지구역, 이동, 이벤트 같은 지역 기반 기능이 Zone 내부 구현을 몰라도 상태 API로 연결될 수 있도록 경계를 마련했습니다.",
    intent:
      "금지구역, 하이퍼루프, 몬스터 스폰, 이벤트 같은 팀원 기능이 지역 구조 위에 붙을 수 있도록 ZoneController와 RegionGraph를 공통 기반으로 제공했습니다.",
    decision:
      "현재 코드맵 스냅샷 기준으로 OnZoneStateChanged를 외부 클래스가 직접 구독한 코드는 확인되지 않습니다. 따라서 실제 구독 사례로 단정하기보다, SetZoneState, SetZonesState, OnZoneStateChanged를 통해 구독 가능한 확장 지점을 제공한 것으로 표현하는 것이 정확합니다.",
    final:
      "외부 기능은 Zone 내부 GameObject 구조를 직접 몰라도 ZoneController API를 통해 지역 상태를 변경하거나 상태 변경 이벤트에 연결될 수 있습니다.",
    next:
      "다음 개선에서는 RestrictedZone, Hyperloop, Event 시스템이 ZoneState 이벤트를 명시적으로 구독하는 예제를 남겨 협업 API의 사용 방식을 더 분명히 만들 수 있습니다.",
    classes: ["ZoneController", "Zone", "ZoneState", "RegionGraph", "PlayerRegionTracker"],
    evidence: [evidence.zoneCulling],
    graph: `flowchart LR
      external["외부 지역 기능"]
      api["ZoneController API"]
      state["ZoneState"]
      zone["Zone"]
      event["OnZoneStateChanged"]

      external --> api --> state --> zone
      api --> event

      click api call selectNode("ZoneController")
      click state call selectNode("ZoneState")
      click zone call selectNode("Zone")`,
  }),
};

Object.assign(nodes, {
  SceneController: cls({
    title: "SceneController",
    summary: "모든 씬 컨트롤러가 따르는 공통 라이프사이클 기반 추상 클래스입니다.",
    source: "src/Assets/00_Scripts/Core/SceneController.cs",
    classes: ["GameSceneManager", "SceneEnterContext"],
    annotation: "abstract",
    intent: "GameSceneManager가 초기화에 필요한 진입 정보를 전달하고, 각 씬은 공통 진입·종료 시점에 자체 작업을 실행합니다.",
    links: ["SceneController --> SceneEnterContext"],
    members: [
      { sig: "+GameScene SceneType", desc: "컨트롤러가 담당하는 씬 종류를 제공합니다." },
      { sig: "+BGMType BGM", desc: "씬의 배경음악 종류를 제공하며 기본값은 타이틀 음악입니다." },
      { sig: "+Initialize(context)", desc: "이전 씬과 함께 전달된 진입 데이터로 씬을 초기화할 수 있게 합니다." },
      { sig: "+Enter()", desc: "씬 초기화가 끝난 뒤 진입 처리를 실행하는 지점입니다." },
      { sig: "+Exit()", desc: "다음 씬을 불러오기 전 현재 씬의 종료 처리를 실행하는 지점입니다." },
    ],
  }),
  GameSceneManager: cls({
    title: "GameSceneManager",
    summary: "씬 전환과 씬 진입 컨텍스트 전달을 중앙에서 관리합니다.",
    source: "src/Assets/00_Scripts/Core/GameSceneManager.cs",
    classes: ["SceneController", "SceneEnterContext"],
    intent: "현재 씬의 종료 처리 이후 새 씬을 비동기로 불러오고, 새 컨트롤러의 초기화와 진입을 순서대로 호출합니다.",
    links: ["GameSceneManager --> SceneEnterContext", "GameSceneManager --> SceneController"],
    members: [
      { sig: "+GameScene CurrentScene", desc: "현재 실행 중인 씬 종류를 보관합니다." },
      { sig: "+bool IsChangingScene", desc: "전환이 진행되는 동안 중복 씬 이동 요청을 막는 데 사용합니다." },
      { sig: "-SceneController currentSceneController", desc: "현재 씬에서 초기화·진입·종료를 호출할 컨트롤러를 보관합니다." },
      { sig: "+ChangeScene(nextScene, payload)", desc: "전환 중이 아닐 때 새 씬과 전달 데이터를 코루틴에 넘깁니다." },
      { sig: "-ChangeSceneRoutine(nextScene, payload) IEnumerator", desc: "기존 씬 종료부터 새 씬 비동기 로드와 진입까지 처리합니다." },
    ],
  }),
  SceneEnterContext: cls({
    title: "SceneEnterContext",
    summary: "씬 전환 시 다음 씬에 전달할 저장 슬롯과 진입 정보를 담는 컨텍스트 객체입니다.",
    source: "src/Assets/00_Scripts/Core/SceneEnterContext.cs",
    classes: ["GameSceneManager", "SceneController"],
    links: ["GameSceneManager --> SceneEnterContext"],
    members: [
      { sig: "+GameScene PreviousScene", desc: "새 씬에 방금 떠난 씬의 종류를 전달합니다." },
      { sig: "+object Payload", desc: "씬 전환 요청에 함께 전달된 데이터를 보관합니다." },
      { sig: "+TryGetPayload(payload) bool", desc: "전달 데이터가 호출자가 요청한 타입과 맞을 때 꺼내 줍니다." },
    ],
  }),
  NewUIManager: cls({
    title: "NewUIManager",
    summary: "UIPanelId 기반으로 UI 패널을 등록하고 Open/Close/Toggle을 처리하는 레지스트리입니다.",
    source: "src/Assets/00_Scripts/Core/NewUIManager.cs",
    classes: ["UIPanel", "UIPanelButton"],
    intent: "씬이 로드되면 패널 ID 목록을 다시 만들고, 열린 패널 집합으로 월드 입력 차단 여부를 계산합니다.",
    links: ["NewUIManager --> UIPanel"],
    members: [
      { sig: "-Dictionary~UIPanelId, UIPanel~ panelMap", desc: "패널 ID로 현재 씬의 패널을 찾을 수 있게 보관합니다." },
      { sig: "-HashSet~UIPanel~ openedPanels", desc: "열린 패널을 추적해 월드 입력 차단 여부를 계산하는 데 씁니다." },
      { sig: "-RebuildPanelMap()", desc: "씬에 속한 패널을 찾아 패널 ID로 다시 등록합니다." },
      { sig: "+Open(id)", desc: "등록된 ID의 패널을 엽니다." },
      { sig: "+Close(id)", desc: "등록된 ID의 패널을 닫습니다." },
      { sig: "+Toggle(id)", desc: "등록된 ID의 패널 열림 상태를 전환합니다." },
      { sig: "+Get(id) T", desc: "ID에 등록된 패널을 호출자가 요청한 타입으로 조회합니다." },
      { sig: "+bool IsWorldInputBlocked", desc: "열린 패널이 하나라도 있으면 월드 입력 차단 상태를 반환합니다." },
    ],
  }),
  UIPanel: cls({
    title: "UIPanel",
    summary: "인벤토리, 장비창, 창고, 제작대 등 모든 UI 패널이 따르는 공통 패널 규격입니다.",
    source: "src/Assets/00_Scripts/UI_Scripts/UILogic/UIPanel.cs",
    classes: ["NewUIManager", "UIPanelButton"],
    intent: "패널마다 고유 ID를 두고 열기·닫기·전환을 공통 규격으로 제공합니다.",
    links: ["NewUIManager --> UIPanel"],
    members: [
      { sig: "+UIPanelId PanelId", desc: "UI 관리자가 패널을 등록하고 찾는 데 쓰는 ID를 제공합니다." },
      { sig: "+bool IsOpen", desc: "패널 오브젝트 자체가 활성 상태인지 반환합니다." },
      { sig: "+Open()", desc: "패널 오브젝트를 활성화합니다." },
      { sig: "+Close()", desc: "패널 오브젝트를 비활성화합니다." },
      { sig: "+Toggle()", desc: "현재 활성 상태에 따라 패널을 열거나 닫습니다." },
      { sig: "+RefreshAll()", desc: "파생 패널이 변경된 데이터를 화면에 반영할 수 있는 갱신 지점입니다." },
    ],
  }),
  UIPanelButton: cls({
    title: "UIPanelButton",
    summary: "버튼 입력을 UIPanelId 기반 UI 명령으로 변환합니다.",
    source: "src/Assets/00_Scripts/UI_Scripts/UILogic/UIPanelButton.cs",
    classes: ["NewUIManager", "UIPanel"],
    links: ["UIPanelButton --> NewUIManager"],
    members: [
      { sig: "-Button button", desc: "UI 명령을 실행할 클릭 이벤트를 연결하는 버튼입니다." },
      { sig: "-UIPanelId targetPanelId", desc: "버튼이 제어할 패널 ID를 보관합니다." },
      { sig: "-UIActionType actionType", desc: "클릭 시 열기·닫기·전환 중 실행할 명령을 정합니다." },
      { sig: "-OnClick()", desc: "설정된 동작과 패널 ID를 UI 관리자에게 전달합니다." },
    ],
  }),
  CraftTreeBuilder: cls({
    title: "CraftTreeBuilder",
    summary: "레시피 데이터를 기반으로 다단계 제작 트리를 재귀적으로 생성합니다.",
    source: "src/Assets/00_Scripts/Craft/CraftTreeBuilder.cs",
    classes: ["CraftTreeNode", "CraftingService", "CraftTreeRenderer"],
    intent: "결과 아이템의 레시피를 찾아 필요한 수량을 하위 재료에 곱해 전달합니다. 같은 탐색 경로에 이미 등장한 아이템에서는 재귀를 멈춥니다.",
    links: ["CraftTreeBuilder --> CraftTreeNode"],
    members: [
      { sig: "-CraftRecipeDatabase recipeDatabase", desc: "결과 아이템 ID에 해당하는 제작 레시피를 찾는 데 사용합니다." },
      { sig: "+CraftTreeBuilder(recipeDatabase)", desc: "재귀 탐색에 사용할 레시피 데이터베이스를 받습니다." },
      { sig: "+BuildTree(rootItemId, needAmount) CraftTreeNode", desc: "목표 아이템과 수량으로 빈 방문 집합에서 트리 생성을 시작합니다." },
      { sig: "-BuildNode(itemId, needAmount, visited) CraftTreeNode", desc: "현재 경로의 중복을 확인하고 레시피의 두 재료를 재귀로 펼칩니다." },
    ],
  }),
  CraftTreeNode: cls({
    title: "CraftTreeNode",
    summary: "제작 결과 또는 재료 아이템을 트리 노드로 표현합니다.",
    source: "src/Assets/00_Scripts/Craft/CraftTreeNode.cs",
    classes: ["CraftTreeBuilder", "CraftTreeRenderer"],
    links: ["CraftTreeNode --> CraftTreeNode : child"],
    members: [
      { sig: "+int ItemId", desc: "이 노드가 나타내는 제작 결과 또는 재료의 ID를 보관합니다." },
      { sig: "+int NeedAmount", desc: "이 노드의 아이템이 몇 개 필요한지 보관합니다." },
      { sig: "+CraftTreeNode Left", desc: "레시피의 첫 번째 재료 노드를 참조합니다." },
      { sig: "+CraftTreeNode Right", desc: "레시피의 두 번째 재료 노드를 참조합니다." },
      { sig: "+bool IsCraftable", desc: "재료 노드가 하나라도 연결되어 있는지 확인합니다." },
      { sig: "+SetChildren(left, right)", desc: "레시피에서 확장한 두 재료 노드를 연결합니다." },
    ],
  }),
  CraftTreeRenderer: cls({
    title: "CraftTreeRenderer",
    summary: "CraftTreeNode 구조를 런타임 UI 노드로 변환합니다.",
    source: "src/Assets/00_Scripts/Craft/CraftTreeRenderer.cs",
    classes: ["CraftTreeNode", "CraftTreeNodeView"],
    links: ["CraftTreeRenderer --> CraftTreeNode"],
    members: [
      { sig: "-RectTransform rootContainer", desc: "생성된 제작 트리 노드가 들어가는 UI 영역입니다." },
      { sig: "-RectTransform lineContainer", desc: "노드 사이의 연결선을 모아 두는 UI 영역입니다." },
      { sig: "+Render(rootNode, craftingService, onNodeClicked)", desc: "이전 표시를 지우고 새 제작 트리와 클릭 동작을 연결합니다." },
      { sig: "-Clear()", desc: "이전에 생성한 제작 노드와 연결선을 모두 제거합니다." },
      { sig: "-CreateNodeRecursive(node, craftingService, depth) CraftTreeNodeView", desc: "현재 노드를 만들고 하위 재료에 표시 영역을 나눠 재귀로 배치합니다." },
      { sig: "-CreateBranch(parent, leftChild, rightChild)", desc: "연결된 재료 노드 수에 맞춰 부모와 재료 사이에 선을 그립니다." },
    ],
  }),
  CraftingService: cls({
    title: "CraftingService",
    summary: "제작 가능 여부, 부족 재료, 실제 제작 처리를 담당합니다.",
    source: "src/Assets/00_Scripts/Craft/CraftingService.cs",
    classes: ["CraftTreeNode", "CraftingStorageAdapter", "Storage"],
    intent: "선택한 노드의 직접 재료를 합산해 보유량을 확인합니다. 제작이 가능하면 해당 재료를 차감하고 결과물 추가를 요청합니다.",
    links: ["CraftingService --> CraftingStorageAdapter"],
    members: [
      { sig: "-CraftingStorageAdapter storageAdapter", desc: "제작에 필요한 재료 조회·차감과 결과물 추가를 위임합니다." },
      { sig: "+CanCraft(rootNode) bool", desc: "선택한 노드를 제작할 직접 재료가 충분한지 확인합니다." },
      { sig: "+TryCraft(rootNode) bool", desc: "재료 보유량 확인 후 직접 재료를 차감하고 결과물을 추가합니다." },
      { sig: "+GetRequiredItems(rootNode) Dictionary~int, int~", desc: "직접 재료를 아이템 ID별 필요 수량으로 합산합니다." },
      { sig: "+GetMissingItems(rootNode) Dictionary~int, int~", desc: "각 직접 재료의 필요 수량에서 총 보유량을 빼 부족분을 집계합니다." },
      { sig: "+GetTotalItemCount(itemId) int", desc: "인벤토리와 창고에 있는 특정 아이템의 총수량을 조회합니다." },
    ],
  }),
  CraftingStorageAdapter: cls({
    title: "CraftingStorageAdapter",
    summary: "제작 서비스가 인벤토리/창고 보유량을 같은 방식으로 조회하고 차감하도록 연결합니다.",
    source: "src/Assets/00_Scripts/Craft/CraftingStorageAdapter.cs",
    classes: ["CraftingService", "Storage"],
    links: ["CraftingStorageAdapter --> Storage"],
    members: [
      { sig: "-Storage inventory", desc: "제작 재료를 먼저 차감하고 결과물을 먼저 넣는 인벤토리입니다." },
      { sig: "-Storage storage", desc: "인벤토리에서 부족한 재료를 차감하거나 결과물을 보관할 창고입니다." },
      { sig: "+GetTotalItemCount(itemId) int", desc: "인벤토리와 창고에 나뉜 같은 아이템의 수량을 합산합니다." },
      { sig: "+HasItem(itemId, amount) bool", desc: "두 저장공간의 합산 수량이 필요한 수량 이상인지를 확인합니다." },
      { sig: "+RemoveItem(itemId, amount) bool", desc: "인벤토리에서 먼저 차감하고 남은 필요 수량은 창고에서 차감합니다." },
      { sig: "+AddItem(itemId, amount) bool", desc: "결과물은 인벤토리에 먼저 추가하고 실패하면 창고에 추가합니다." },
    ],
  }),
  IItemContainer: cls({
    title: "IItemContainer",
    summary: "서로 다른 아이템 창을 같은 이동 시스템에 연결하기 위한 공통 인터페이스입니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/IItemContainer.cs",
    classes: ["InventoryContainerAdapter", "StorageContainerAdapter", "TargetInventoryContainerAdapter", "EquipmentAdapter", "UIItemMoveManager"],
    annotation: "interface",
    intent: "이동 관리자는 같은 인터페이스로 슬롯을 조회·검증하고 변경과 화면 갱신을 요청합니다.",
    links: ["IItemContainer <|.. InventoryContainerAdapter", "IItemContainer <|.. StorageContainerAdapter", "IItemContainer <|.. TargetInventoryContainerAdapter", "IItemContainer <|.. EquipmentAdapter"],
    members: [
      { sig: "+ItemContainerType ContainerType", desc: "어떤 종류의 저장공간인지 이동 관리자에게 알려 줍니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "주어진 좌표가 이 저장공간의 유효한 슬롯인지 확인합니다." },
      { sig: "+GetItemId(x, y) int", desc: "주어진 슬롯에 든 아이템의 ID를 읽어 옵니다." },
      { sig: "+GetAmount(x, y) int", desc: "주어진 슬롯에 든 아이템의 수량을 읽어 옵니다." },
      { sig: "+SetSlot(x, y, itemId) bool", desc: "슬롯에 지정한 아이템과 수량을 기록할 수 있게 합니다." },
      { sig: "+ClearSlot(x, y) bool", desc: "이동 후 출발지 슬롯의 아이템을 비울 수 있게 합니다." },
      { sig: "+CanDrop(payload, toX, toY) bool", desc: "드래그 중인 아이템을 대상 슬롯에 놓을 수 있는지 확인합니다." },
      { sig: "+RefreshUI()", desc: "변경된 슬롯 상태를 해당 화면에 반영하도록 요청합니다." },
    ],
  }),
  UIItemMoveManager: cls({
    title: "UIItemMoveManager",
    summary: "컨테이너 간 이동, 병합, 스왑, 자동 이동, 장비 검증을 중앙에서 처리합니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/UIItemMoveManager.cs",
    classes: ["IItemContainer", "Storage", "EquipmentAdapter"],
    intent: "출발지와 목적지를 공통 컨테이너로 조회해 이동·교체를 검증합니다. 이동 중 일부 기록이 실패하면 바뀐 슬롯을 되돌리는 분기가 있습니다.",
    links: ["UIItemMoveManager --> IItemContainer"],
    members: [
      { sig: "-Dictionary~ItemContainerType, IItemContainer~ containers", desc: "저장공간 종류로 조회할 수 있게 각 컨테이너를 등록합니다." },
      { sig: "-HashSet~ItemContainerType~ activeUIStates", desc: "퀵무브 목적지를 결정할 때 참고할 열린 화면의 종류를 보관합니다." },
      { sig: "+RegisterContainer(container)", desc: "새 컨테이너를 해당 저장공간 종류로 등록합니다." },
      { sig: "+CanMove(fromType, toType, toX) bool", desc: "출발과 목적지 슬롯에 대해 이동·병합·교체가 가능한지 확인합니다." },
      { sig: "+TryMove(fromType, toType, toX) bool", desc: "검증을 통과한 이동·교체·병합을 적용하고 화면을 갱신합니다." },
      { sig: "-TryMerge(from, to, toX) bool", desc: "같은 아이템을 최대 스택 수량까지 목적지에 합칩니다." },
      { sig: "+TryAutoMove(fromType, fromX, fromY) bool", desc: "열린 창과 아이템 종류에 따라 자동 이동할 공간이나 장비 슬롯을 고릅니다." },
    ],
  }),
  InventoryContainerAdapter: cls({
    title: "InventoryContainerAdapter",
    summary: "인벤토리 HUD와 Storage 모델을 IItemContainer로 연결하는 Adapter입니다.",
    source: "src/Assets/00_Scripts/Inventory_Scripts/InventoryLogic/InventoryContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["InventoryContainerAdapter ..|> IItemContainer", "InventoryContainerAdapter --> Storage"],
    members: [
      { sig: "-PlayerInventoryHud hud", desc: "인벤토리 슬롯 내용을 다시 그릴 화면을 참조합니다." },
      { sig: "+ItemContainerType ContainerType", desc: "이동 관리자에게 인벤토리 컨테이너로 등록될 종류를 제공합니다." },
      { sig: "+SetSlot(x, y, itemId) bool", desc: "좌표를 검사한 뒤 인벤토리 슬롯에 아이템과 수량을 기록합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "유효한 인벤토리 좌표로의 드롭을 이동 관리자에게 전달합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "소비 아이템은 사용을 먼저 시도하고 그 외에는 자동 이동을 요청합니다." },
      { sig: "+RefreshUI()", desc: "인벤토리 HUD에 변경된 슬롯 내용을 다시 표시합니다." },
    ],
  }),
  StorageContainerAdapter: cls({
    title: "StorageContainerAdapter",
    summary: "창고 패널과 Storage 모델을 IItemContainer로 연결하는 Adapter입니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/StorageContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["StorageContainerAdapter ..|> IItemContainer", "StorageContainerAdapter --> Storage"],
    members: [
      { sig: "-StoragePanelUI panelUI", desc: "창고 슬롯 내용을 다시 그릴 패널을 참조합니다." },
      { sig: "+ItemContainerType ContainerType", desc: "이동 관리자에게 창고 컨테이너로 등록될 종류를 제공합니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "런타임 창고 모델에서 해당 슬롯 좌표가 유효한지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "창고의 지정 슬롯으로 옮기는 요청을 이동 관리자에게 전달합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "창고에서 클릭한 아이템의 자동 이동을 요청합니다." },
      { sig: "+RefreshUI()", desc: "창고 패널에 최신 슬롯 상태를 다시 표시합니다." },
    ],
  }),
  TargetInventoryContainerAdapter: cls({
    title: "TargetInventoryContainerAdapter",
    summary: "루팅 창과 Storage 모델을 IItemContainer로 연결하는 Adapter입니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/TargetInventoryContainerAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["TargetInventoryContainerAdapter ..|> IItemContainer", "TargetInventoryContainerAdapter --> Storage"],
    members: [
      { sig: "-TargetInventoryHud hud", desc: "탐험 중 조회하는 루팅창의 HUD를 참조합니다." },
      { sig: "+ItemContainerType ContainerType", desc: "이동 관리자에게 루팅 컨테이너로 등록될 종류를 제공합니다." },
      { sig: "+IsValidSlot(x, y) bool", desc: "루팅 창의 슬롯 범위에 해당 좌표가 포함되는지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "루팅 창으로 드롭한 아이템의 이동을 요청합니다." },
      { sig: "+HandleClick(x, y) bool", desc: "클릭한 전리품을 루팅 창에서 자동 이동하도록 요청합니다." },
      { sig: "+RefreshUI()", desc: "루팅 창에 변경된 슬롯 내용을 다시 표시합니다." },
    ],
  }),
  EquipmentAdapter: cls({
    title: "EquipmentAdapter",
    summary: "장비창을 IItemContainer로 연결하고 슬롯 타입 검증과 장비 스탯 반영을 처리합니다.",
    source: "src/Assets/00_Scripts/Equipment/EquipmentAdapter.cs",
    classes: ["IItemContainer", "Storage", "UIItemMoveManager"],
    links: ["EquipmentAdapter ..|> IItemContainer", "EquipmentAdapter --> Storage"],
    members: [
      { sig: "-EquipmentHud hud", desc: "장착 상태를 화면에 반영할 장비 HUD를 참조합니다." },
      { sig: "+CanEquipItemToSlot(itemId, x, y) bool", desc: "아이템의 장비 부위가 대상 장비 슬롯과 일치하는지 확인합니다." },
      { sig: "+HandleDrop(payload, toX, toY) bool", desc: "놓은 아이템에 맞는 장비 위치를 구해 이동을 요청합니다." },
      { sig: "+SetSlot(x, y, itemId) bool", desc: "장비 슬롯에 아이템을 기록하고 변경된 장비의 능력치를 반영합니다." },
      { sig: "+ClearSlot(x, y) bool", desc: "장비 슬롯을 비우고 해제한 장비의 능력치를 제거합니다." },
      { sig: "-UpdatePlayerStats(oldItemId, newItemId)", desc: "이전 장비의 능력치를 빼고 새 장비의 능력치를 더합니다." },
      { sig: "+RefreshUI()", desc: "장비 HUD에 변경된 장착 상태를 다시 표시합니다." },
    ],
  }),
  Storage: cls({
    title: "Storage",
    summary: "인벤토리, 창고, 장비창, 루팅창이 공유하는 런타임 슬롯 데이터 모델입니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/Storage.cs",
    classes: ["StorageSlot", "StorageData", "StorageRepository"],
    intent: "런타임 슬롯은 2차원 배열로 접근하며, 저장할 때는 아이템이 들어 있는 슬롯만 저장용 데이터로 변환합니다.",
    links: ["Storage *-- StorageSlot", "Storage --> StorageData"],
    members: [
      { sig: "-StorageSlot[,] slots", desc: "좌표별 아이템과 수량을 보관하는 2차원 슬롯 배열입니다." },
      { sig: "+LoadFromDB(rows)", desc: "저장 데이터의 좌표와 수량으로 슬롯을 복구합니다." },
      { sig: "+GetSlot(x, y) StorageSlot", desc: "유효한 좌표의 런타임 슬롯을 조회합니다." },
      { sig: "+SetItem(x, y, itemId)", desc: "지정한 위치에 아이템 ID와 수량을 기록합니다." },
      { sig: "+ClearSlot(x, y)", desc: "아이템이 이동한 뒤 지정 슬롯을 빈 상태로 바꿉니다." },
      { sig: "+ExportToStorageData(storageType, saveId) List~StorageData~", desc: "아이템이 있는 슬롯만 저장 공간 종류와 저장 슬롯 ID를 포함해 내보냅니다." },
    ],
  }),
  StorageSlot: cls({
    title: "StorageSlot",
    summary: "Storage의 한 칸을 표현하는 슬롯 데이터입니다.",
    source: "src/Assets/00_Scripts/Storage_Scripts/StorageLogic/StorageSlot.cs",
    classes: ["Storage"],
    links: ["Storage *-- StorageSlot"],
    members: [
      { sig: "+int X", desc: "슬롯의 가로 좌표를 저장합니다." },
      { sig: "+int Y", desc: "슬롯의 세로 좌표를 저장합니다." },
      { sig: "+int ItemId", desc: "이 슬롯에 들어 있는 아이템의 ID를 보관합니다." },
      { sig: "+int Amount", desc: "이 슬롯에 들어 있는 아이템의 수량을 보관합니다." },
      { sig: "+bool IsEmpty", desc: "아이템 ID가 음수이거나 수량이 0 이하이면 빈 슬롯으로 판단합니다." },
      { sig: "+SetItem(itemId, amount)", desc: "슬롯에 아이템 ID와 수량을 기록합니다." },
      { sig: "+Clear()", desc: "아이템 ID와 수량을 빈 슬롯의 값으로 초기화합니다." },
    ],
  }),
  StorageData: cls({
    title: "StorageData",
    summary: "Storage와 StorageRepository가 슬롯 저장·복원에 사용하는 데이터입니다. 공개 코드에는 StorageRepository의 사용처가 포함돼 있습니다.",
    source: "src/Assets/00_Scripts/DataBase/StorageRepository.cs",
    classes: ["Storage", "StorageRepository"],
    links: ["Storage --> StorageData"],
    members: [],
  }),
  StorageRepository: cls({
    title: "StorageRepository",
    summary: "StorageData와 SQLite row 사이를 매핑하는 Repository입니다.",
    source: "src/Assets/00_Scripts/DataBase/StorageRepository.cs",
    classes: ["StorageData", "StorageItem", "DBLoader"],
    intent: "저장 슬롯 ID로 SQLite 행을 조회하고 저장용 데이터로 변환합니다. 슬롯 데이터를 다시 저장할 때 기존 행을 지우고 새 행을 추가할 수 있습니다.",
    links: ["StorageRepository --> DBLoader", "StorageRepository --> StorageData"],
    members: [
      { sig: "-DBLoader _dbLoader", desc: "플레이어 저장 데이터가 있는 SQLite 연결을 조회합니다." },
      { sig: "+GetAll() IEnumerable~StorageData~", desc: "저장 테이블의 모든 행을 런타임 저장 데이터로 읽습니다." },
      { sig: "+MapFromRow(row) StorageData", desc: "SQLite의 저장 행을 런타임 저장 데이터로 바꿉니다." },
      { sig: "+DeleteAllBySaveId(saveId)", desc: "특정 저장 슬롯에 속한 아이템 행을 한꺼번에 지웁니다." },
      { sig: "+Add(data)", desc: "슬롯의 저장용 데이터를 SQLite 테이블에 행으로 추가합니다." },
      { sig: "+GetBySaveId(saveId) IEnumerable~StorageData~", desc: "특정 저장 슬롯에 속하는 아이템 데이터만 조회합니다." },
    ],
  }),
  StorageItem: cls({
    title: "StorageItem",
    summary: "SQLite player storage table row를 표현하는 DB 모델입니다.",
    source: "src/Assets/00_Scripts/DataBase/PlayerStorageDB.cs",
    classes: ["StorageRepository", "StorageData"],
    links: ["StorageRepository --> StorageItem"],
    members: [
      { sig: "+int Id", desc: "SQLite 저장 테이블이 개별 행을 식별하는 키입니다." },
      { sig: "+int SaveId", desc: "이 아이템 기록이 속한 저장 슬롯 ID입니다." },
      { sig: "+int StorageType", desc: "인벤토리·창고·장비창 등 저장공간의 종류를 기록합니다." },
      { sig: "+int ItemId", desc: "저장한 슬롯에 있던 아이템 ID를 기록합니다." },
      { sig: "+int Quantity", desc: "저장한 슬롯에 있던 아이템 수량을 기록합니다." },
      { sig: "+int X", desc: "복원할 슬롯의 가로 좌표를 기록합니다." },
      { sig: "+int Y", desc: "복원할 슬롯의 세로 좌표를 기록합니다." },
    ],
  }),
  DBLoader: cls({
    title: "DBLoader",
    summary: "StreamingAssets의 SQLite DB 파일을 검색하고 연결을 캐싱/복구합니다.",
    source: "src/Assets/00_Scripts/DataBase/DBLoader.cs",
    classes: ["StorageRepository", "GameRepositories"],
    links: ["StorageRepository --> DBLoader"],
    members: [
      { sig: "+Dictionary~string, SQLiteConnection~ dbConnections", desc: "파일 키별로 열어 둔 SQLite 연결을 보관합니다." },
      { sig: "-GetDatabaseFiles() string[]", desc: "SQLite 파일 경로 목록을 찾고 다음 조회에 재사용합니다." },
      { sig: "+ConnectSQLite()", desc: "발견한 데이터베이스 파일에 대한 SQLite 연결을 준비합니다." },
      { sig: "+GetConnection(key) SQLiteConnection", desc: "요청한 키의 연결을 반환하고 필요하면 연결을 다시 준비합니다." },
    ],
  }),
  GameRepositories: cls({
    title: "GameRepositories",
    summary: "DBLoader에서 연결을 받아 도메인별 Repository를 구성합니다.",
    source: "src/Assets/00_Scripts/DataBase/GameRepositories.cs",
    classes: ["DBLoader", "StorageRepository"],
    links: ["GameRepositories --> DBLoader"],
    members: [
      { sig: "+ItemRepository Items", desc: "게임 아이템 데이터 조회용 저장소를 제공합니다." },
      { sig: "+MonsterSpawnPointRepository MonsterSpawns", desc: "몬스터 생성 위치 데이터 저장소를 제공합니다." },
      { sig: "+ItemContainerSpawnPointRepository ItemContainerSpawns", desc: "아이템 상자 생성 위치 데이터 저장소를 제공합니다." },
      { sig: "+StorageRepository Storages", desc: "보관 슬롯의 저장과 조회에 사용하는 저장소를 제공합니다." },
      { sig: "+SaveFileRepository SaveFiles", desc: "세이브 파일 정보에 접근하는 저장소를 제공합니다." },
    ],
  }),
  PlayerRegionTracker: cls({
    title: "PlayerRegionTracker",
    summary: "플레이어가 현재 어느 Region에 있는지 감지하고 변경 이벤트를 발행합니다.",
    source: "src/Assets/00_Scripts/Player/Core/PlayerRegionTracker.cs",
    classes: ["ZoneController", "RegionGraph"],
    links: ["ZoneController --> PlayerRegionTracker"],
    members: [
      { sig: "+Region CurrentRegion", desc: "플레이어의 마지막으로 확인된 현재 지역을 제공합니다." },
      { sig: "+Action~Region~ OnRegionChanged", desc: "현재 지역이 바뀌었을 때 새 지역을 구독자에게 알립니다." },
      { sig: "+SetRegion(newRegion)", desc: "지역이 바뀐 경우 현재 지역을 기록하고 변경 이벤트를 보냅니다." },
      { sig: "-TryGetGroundRegion(region) bool", desc: "발밑을 Raycast해 바닥의 RegionSurface에서 지역을 읽습니다." },
    ],
  }),
  RegionGraph: cls({
    title: "RegionGraphSO",
    summary: "지역과 인접 지역 관계를 데이터로 표현해 Zone Culling의 기준을 제공합니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/RegionGraph.cs",
    classes: ["RegionNodeData", "ZoneController"],
    intent: "ZoneController가 이 에셋의 지역별 인접 목록을 사용해 현재 위치 주변의 활성 범위를 계산합니다.",
    links: ["RegionGraphSO *-- RegionNodeData"],
    members: [
      { sig: "+List~RegionNodeData~ nodes", desc: "지역마다 인접 지역을 기록한 그래프 항목을 보관합니다." },
    ],
  }),
  RegionNodeData: cls({
    title: "RegionNodeData",
    summary: "한 Region과 해당 Region의 인접 Region 목록을 보관합니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/RegionGraph.cs",
    classes: ["RegionGraph"],
    members: [
      { sig: "+Region region", desc: "이 그래프 항목의 기준 지역을 지정합니다." },
      { sig: "+List~Region~ adjacentRegions", desc: "기준 지역과 함께 유지할 인접 지역 목록을 보관합니다." },
    ],
  }),
  RegionZoneEntry: cls({
    title: "RegionZoneEntry",
    summary: "Inspector에서 Region과 Zone 오브젝트를 연결하기 위한 매핑 엔트리입니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/RegionZoneEntry.cs",
    classes: ["ZoneController", "Zone"],
    links: ["RegionZoneEntry --> Zone"],
    members: [
      { sig: "+Region region", desc: "Zone 오브젝트와 연결할 지역 구분입니다." },
      { sig: "+Zone zone", desc: "해당 지역의 활성 상태를 제어할 Zone 오브젝트입니다." },
    ],
  }),
  ZoneController: cls({
    title: "ZoneController",
    summary: "현재 지역과 인접 지역만 활성화하고 협업 기능을 위한 Zone 상태 API를 제공합니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/ZoneController.cs",
    classes: ["PlayerRegionTracker", "RegionGraph", "Zone", "ZoneState"],
    intent: "이전 활성 지역과 다음 활성 지역을 비교해 바뀐 Zone만 켜거나 끕니다. 지역 상태 변경은 호출 API와 이벤트로 노출합니다.",
    links: ["ZoneController --> PlayerRegionTracker", "ZoneController --> RegionGraphSO", "ZoneController --> Zone"],
    members: [
      { sig: "-RegionGraphSO regionGraph", desc: "현재 지역 주변에서 함께 활성화할 인접 관계를 제공합니다." },
      { sig: "-Dictionary~Region, Zone~ regionZoneMap", desc: "지역 이름으로 실제 Zone 오브젝트를 조회합니다." },
      { sig: "-HashSet~Region~ activeRegions", desc: "다음 활성 집합과 비교할 현재 활성 지역들을 보관합니다." },
      { sig: "+Action~Region, ZoneState~ OnZoneStateChanged", desc: "상태가 바뀐 지역과 새 상태를 구독자에게 알립니다." },
      { sig: "+SetZoneState(region, state)", desc: "지정한 지역의 Zone에 새 상태를 전달합니다." },
      { sig: "+SetZonesState(regions, state)", desc: "주어진 여러 지역에 같은 Zone 상태를 적용합니다." },
      { sig: "-UpdateZones(nextRegions)", desc: "활성 집합에 새로 들어온 지역은 켜고 빠진 지역은 끕니다." },
      { sig: "-GetRegionsToActivate(currentRegion) HashSet~Region~", desc: "현재 지역과 그래프에 기록된 인접 지역을 다음 활성 집합으로 만듭니다." },
    ],
  }),
  Zone: cls({
    title: "Zone",
    summary: "지역 단위 GameObject로 지역 타입과 Zone 상태를 보유합니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/Zone.cs",
    classes: ["ZoneController", "ZoneState"],
    links: ["Zone --> ZoneState"],
    members: [
      { sig: "+Region RegionType", desc: "이 Zone 오브젝트가 담당하는 지역을 제공합니다." },
      { sig: "-ZoneState zoneState", desc: "현재 적용된 지역 상태를 보관합니다." },
      { sig: "+SetZoneState(state)", desc: "다른 기능이 조회할 수 있도록 Zone의 상태 값을 갱신합니다." },
      { sig: "+GetZoneState() ZoneState", desc: "다른 기능이 조회할 수 있도록 현재 상태를 반환합니다." },
      { sig: "-SpawnMonster()", desc: "지역의 몬스터 생성 지점과 설정을 사용해 몬스터를 생성합니다." },
      { sig: "-SpawnItemContainer()", desc: "지역의 아이템 상자 생성 지점에서 상자를 생성합니다." },
    ],
  }),
  ZoneState: cls({
    title: "ZoneState",
    summary: "Normal, Warning, Restricted 같은 지역 상태를 표현하는 enum입니다.",
    source: "src/Assets/00_Scripts/ZoneControllers/ZoneState.cs",
    classes: ["Zone", "ZoneController"],
    annotation: "enumeration",
    members: [
      { sig: "+RestrictedArea", desc: "진입한 플레이어에게 제한구역 처리를 적용하는 상태입니다." },
      { sig: "+NormalArea", desc: "Zone 오브젝트에 기본값으로 설정된 일반 지역 상태입니다." },
      { sig: "+WarningArea", desc: "경고 지역을 구분할 수 있도록 정의된 상태입니다." },
    ],
  }),
});

// 파트는 게임 흐름 순서(탐험 → 파밍·보관 → 제작)로 보여 준다. README의 파트 표와 같은 순서다.
const cases = [
  {
    id: "zone-culling",
    step: "탐험",
    scope: "플레이어가 선 지역(Region)과 이웃 지역의 오브젝트 묶음(Zone)만 켜는 활성화, 지역 인접 그래프, 현재 지역 판정, 몬스터·상자 스폰 배치, Zone 상태 API",
    heroMedia: "zoneCulling",
    heroStat: { value: "4.75ms → 2.75ms", label: "같은 게임 씬에서 Update에 걸린 CPU 시간 (모든 Zone을 켠 상태 대비)", note: "개발 환경(9950X)에서 측정" },
    title: "지금 있는 곳과 그 옆만 깨어 있는 맵",
    nodeId: "zone-culling",
    card: "지역을 옮겨 다니며 싸우고 줍는 탐험이 끊기지 않도록, 플레이어가 있는 지역과 바로 옆 지역만 깨워 두는 맵",
    play: "플레이어가 지역 경계를 넘으면 오브젝트 목록에서 새로 가까워진 지역이 켜지고, 멀어진 지역은 꺼집니다. 같은 게임 씬의 Update CPU는 약 4.75ms에서 2.75ms로 줄었습니다(약 42%).",
    intent: "탐험에서 플레이어는 무작위 시작 지점에서 지역을 옮겨 다니며 상자를 열고 몬스터와 싸웁니다. 전투와 파밍이 재미있어도 맵 전체가 계속 돌아가 끊긴다면 그 흐름이 먼저 무너진다고 봤습니다. 먼 지역까지 모두 Update를 돌리고 메모리를 차지하면 결국 사양을 잡아먹어 플레이 경험을 해칩니다.",
    design: "그래서 맵을 지역 단위로 나누고, 플레이어가 있는 지역과 바로 옆 지역만 깨워 두기로 했습니다. 지역끼리의 인접 관계는 코드가 아니라 데이터로 두고, 몬스터·상자 스폰 지점도 같은 맵 데이터로 배치했습니다. 금지구역·하이퍼루프 같은 지역 기반 기능(팀원 구현)도 같은 지역 구분을 쓰도록 했습니다.",
    build: "플레이어 발밑으로 Raycast를 내려 현재 지역을 확인하고, 지역이 바뀔 때만 알립니다. 그러면 지역 그래프에서 현재·인접 지역을 구해 이전에 켜 둔 집합과의 차이만 켜고 끕니다. 화면에 그리지 않는 렌더링 컬링이 아니라 Zone 오브젝트 자체를 켜고 끄는 방식입니다. 몬스터·상자 스폰 지점은 SQLite 데이터에서 불러옵니다. 외부 기능이 Zone 내부를 몰라도 지역 상태를 바꾸고 구독할 수 있는 상태 API도 두었습니다.",
    problems: [
      { problem: "맵 전체와 몬스터·상자를 켜 둔 상태에서는 같은 게임 씬의 Update CPU가 약 4.75ms였고, 플레이 중 끊김이 있었습니다. 모든 Zone을 계속 켜 두는 방식과 플레이어 위치 기준으로 필요한 지역만 켜는 방식을 비교했습니다.", judgment: "탐험 중의 끊김은 전투·파밍의 재미보다 먼저 체감되고, 플레이어가 닿지 않는 먼 지역의 Update와 메모리는 사양만 잡아먹고 경험에 보태는 것이 없으므로 처리하지 않는 것이 맞다고 판단했습니다.", solution: "현재 지역과 인접 지역만 활성 집합으로 유지하고, 지역이 바뀔 때 이전 집합과의 차이만 HashSet으로 계산해 필요한 Zone만 켜고 끄게 했습니다." },
    ],
    structure: ["PlayerRegionTracker", "바닥 Raycast", "OnRegionChanged", "RegionGraphSO", "HashSet 차집합", "Zone SetActive"],
    implementation: "PlayerRegionTracker가 Region 변경 이벤트를 보내면 ZoneController가 RegionGraphSO의 인접 정보를 조회합니다. 현재 활성 집합과 다음 집합의 차이만 계산해 필요한 Zone에만 SetActive를 호출했습니다. 외부 기능은 ZoneController의 SetZoneState·SetZonesState·OnZoneStateChanged로만 지역 상태에 접근합니다.",
    evidence: "동일 게임 씬 개발 환경(9950X)에서 전체 Zone 활성 상태와 Update CPU를 비교했습니다. 약 4.75ms에서 2.75ms로, 평균 기준 약 42% 줄었습니다. 실제 플레이에서도 전체를 켜 둔 상태보다 끊김이 줄어드는 것을 확인했습니다.",
    feedback: "지역 인접 그래프(RegionGraph)를 사람이 직접 설정해야 합니다. 맵 데이터에서 인접 관계를 뽑아내거나 검증하는 편집 도구가 있으면 설정 실수를 줄일 수 있습니다. Zone 상태 API는 만들었지만 최종 금지구역은 지역 판정만 공유하고 상태를 따로 관리해, 지역 상태의 원본이 두 곳으로 나뉜 채 데모를 마쳤습니다.",
  },
  {
    id: "item-container",
    step: "파밍·보관",
    scope: "인벤토리·창고·장비창·루팅창 이동 규칙(퀵무브·장비 교체 포함), 상자 루팅 테이블, SQLite 저장·세이브 슬롯",
    heroMedia: "itemContainer",
    title: "들고 나온 전리품이 그대로 남는 저장공간",
    nodeId: "item-container-transaction",
    card: "상자에서 주운 전리품을 루팅창·인벤토리·창고·장비창 사이로 같은 규칙으로 옮기고, 탈출 뒤 정리한 상태 그대로 다음 탐험까지 남기는 저장공간",
    play: "아이템을 칸에 옮겨 담고 저장하면 'DB 저장 완료'가 뜹니다. 씬을 다시 실행해도 같은 아이템이 같은 칸에 그대로 돌아옵니다.",
    intent: "살아서 탈출하면 전리품이 다음 탐험의 장비와 재료로 남고, 죽으면 입고 있던 장비와 이번에 얻은 아이템을 모두 잃는 것이 이 게임의 긴장감입니다. 그래서 아이템을 화면 속 숫자가 아니라 플레이어가 위험을 감수해 얻은 재산으로 봤습니다.",
    design: "창고·장비·루팅을 각각의 UI 기능으로 따로 붙이지 않고, 전리품을 줍고 → 옮기고 → 보관하고 → 다음 실행까지 남기는 하나의 흐름으로 설계했습니다. 어느 저장공간 사이를 오가도 아이템이 복사되거나 사라지지 않아야 하고, 플레이어가 정리한 자리 그대로 남아야 했습니다.",
    build: "인벤토리·창고·장비창·루팅창을 모두 하나의 공통 규칙(읽기·검증·옮기기·비우기·화면 갱신)으로 다루고, 칸 수나 장비 부위 제한 같은 차이는 저장공간마다 붙인 어댑터가 맡게 했습니다. 이동 요청은 한 곳에서 검증한 뒤 옮기거나 맞바꾸고, 중간 기록에 실패하면 원래 칸으로 되돌립니다. 퀵무브는 열린 창에 맞춰 목적지를 정합니다(루팅창이 열려 있으면 인벤토리와 루팅창 사이, 창고가 열려 있으면 창고, 둘 다 닫혀 있으면 장비 가능한 아이템만 장비창으로). 저장할 때는 비어 있지 않은 칸만 저장 데이터로 바꿔 SQLite 세이브 슬롯에 넣고, 불러올 때 저장공간별로 다시 나눠 채웁니다.",
    problems: [
      { problem: "창고를 추가하려 할 때 인벤토리·장비·루팅 코드가 서로를 직접 참조하고 있었습니다. 퀵무브나 장비 교체를 붙일수록 여러 클래스를 함께 고쳐야 했고, 저장공간마다 이동 규칙이 조금씩 달라졌습니다.", judgment: "전리품은 플레이어의 재산이므로, 어느 저장공간 사이를 오가든 같은 규칙으로 검증돼야 복사·증발 없이 믿고 옮길 수 있다고 판단했습니다. 그래서 저장공간의 종류가 아니라 아이템 이동의 공통 규칙을 먼저 분리했습니다.", solution: "공통 컨테이너 규격(IItemContainer)과 저장공간별 어댑터, 이동을 조율하는 UIItemMoveManager로 나눴습니다. 이후 창고는 UI를 추가하는 것만으로 같은 이동 흐름에 연결됐습니다." },
      { problem: "게임 중에는 2차원 칸 배열이 다루기 편하지만, SQLite에는 어느 세이브 슬롯의 어느 저장공간에 어떤 아이템이 몇 개, 어느 좌표에 있는지가 필요했습니다.", judgment: "탈출 뒤 플레이어가 직접 정리한 상태가 다음 실행에서도 그대로 남아야 전리품이 다음 탐험으로 이어진다고 판단했습니다. 제작 레시피 같은 고정 데이터와 플레이어가 가진 전리품은 따로 저장해야 했습니다.", solution: "게임 중 저장공간을 DB 행과 직접 묶지 않고, 저장 시점에만 비어 있지 않은 칸을 저장 데이터(저장공간 종류·세이브 ID·아이템·수량·좌표)로 바꿔 넣었습니다. 불러올 때는 세이브 ID로 조회해 저장공간별로 복원합니다." },
    ],
    structure: ["UI 이동 요청", "UIItemMoveManager", "IItemContainer", "컨테이너별 Adapter", "검증·이동·스왑", "StorageData", "StorageRepository·SQLite"],
    implementation: "IItemContainer는 칸 조회·검증·이동의 공통 계약을 제공하고, 인벤토리·창고·장비·루팅 컨테이너는 Adapter로 각 규칙을 적용합니다. UIItemMoveManager는 이동 요청의 검증과 갱신 순서를 조율합니다. 저장은 Storage.ExportToStorageData → SaveManager → StorageRepository 순서로 SQLite에 넣고, GetBySaveId로 복원합니다.",
    evidence: "창고·장비창·인벤토리 사이 이동과 저장 결과를 실행 화면으로 확인했습니다. 저장 전후 아이템 총량을 자동으로 검증하는 장치는 없습니다.",
    feedback: "루팅창·창고·장비창 사이를 오가는 이동과 퀵무브는 영상으로 남기지 못했습니다. 퀵무브 목적지 우선순위가 아직 UIItemMoveManager 안에 있습니다. 다시 만든다면 목적지 선택을 별도 정책 객체로 나누고, 스택 병합·이동 실패까지 포함한 트랜잭션 경계와 저장 전후 총량 검증을 두겠습니다.",
  },
  {
    id: "crafting-tree",
    step: "제작",
    scope: "ScriptableObject 레시피, 재귀 제작 트리와 제작 UI, 제작 처리(재료 확인·차감·결과 지급)",
    heroMedia: "craftingTree",
    title: "다음 탐험의 목표가 되는 제작 트리",
    nodeId: "recursive-crafting-tree",
    card: "상위 장비 하나를 고르면 최하위 재료와 지금 가진 수량까지 한 화면에 펼쳐, 다음 탐험에서 무엇을 챙겨 올지 정하게 하는 제작 트리",
    play: "목록에서 장비를 고르면 그 장비를 만드는 재료가 최하위까지 트리로 펼쳐지고, 재료마다 보유/필요 수량(예: 0/1)이 붙습니다. 모자란 수량은 빨간 숫자로 보이고, 재료를 고르면 그 아래로 이어지는 갈래가 붉게 묶여 표시됩니다.",
    intent: "제작을 운 좋게 얻은 재료를 소비하는 기능이 아니라, '이번에는 무엇을 더 챙겨 나와야 하나'를 정하게 하는 목표로 만들고 싶었습니다. 그래야 탈출해서 가져온 전리품이 다음 탐험의 목표로 이어집니다.",
    design: "상위 장비 하나를 고르면 최하위 재료까지의 관계와 지금 가진 수량을 함께 보여 줍니다. 실제 제작은 고른 장비의 바로 아래 재료 두 개부터 한 단계씩 진행하고, 재료는 인벤토리와 창고를 합쳐 셉니다.",
    build: "레시피는 결과 아이템과 재료 두 개를 가진 ScriptableObject로 관리합니다. 트리 생성기가 레시피를 재귀로 따라가 최하위 재료까지 완성된 트리를 먼저 만들고, 화면은 완성된 트리만 그립니다. 제작 처리는 인벤토리·창고 수량을 확인해 재료를 차감한 뒤 결과물을 인벤토리에, 자리가 없으면 창고에 넣습니다.",
    problems: [
      { problem: "재료가 여러 단계로 이어져 있어, 재료를 조회하는 동안 화면을 단계별로 붙여 나가면 관계가 덜 완성된 상태가 그대로 보였습니다. 조회하며 단계별로 갱신하는 방식과, 관계를 먼저 완성한 뒤 한 번에 출력하는 방식을 비교했습니다.", judgment: "기다리는 시간보다 정보가 덜 완성된 채 바뀌는 화면이 더 답답하고, 목표 전체를 한 번에 봐야 다음 탐험에서 챙길 재료를 정할 수 있다고 판단했습니다.", solution: "CraftTreeBuilder가 레시피를 재귀 탐색해 완성된 CraftTreeNode를 돌려주고, CraftTreeRenderer는 완성된 결과만 출력하도록 책임을 나눴습니다. 실제 제작은 CraftingService가 따로 맡습니다." },
    ],
    structure: ["상위 아이템 선택", "CraftRecipe", "CraftTreeBuilder 재귀 탐색", "CraftTreeNode 완성", "CraftTreeRenderer", "CraftingService"],
    implementation: "CraftTreeBuilder가 레시피와 하위 재료를 재귀적으로 완성한 뒤 CraftTreeNode를 반환하고, CraftTreeRenderer가 완성된 결과만 UI로 변환합니다. CraftingService는 CraftingStorageAdapter로 인벤토리·창고 수량을 합쳐 재료·공간을 검증한 뒤 차감과 지급을 처리합니다.",
    evidence: "상위 장비 선택부터 최하위 재료·보유 수량 표시, 중간 재료 제작까지 실행 화면으로 확인했습니다. 처리 시간은 따로 측정하지 않았습니다.",
    feedback: "중간 재료를 실제로 만들어 목표 장비까지 올라가는 과정은 영상으로 남기지 못했습니다. 조회할 때마다 트리와 UI를 새로 만듭니다. 결과물을 넣을 공간이 없을 때 재료 차감까지 완전히 되돌리는 처리도 부족해, 레시피가 늘어나면 캐싱과 명시적인 제작 트랜잭션이 필요합니다.",
  },
];

// 전체 시스템 지도: 한 판의 순서 축 → 하위 노드 → 상세 → 시스템·클래스·코드 노드.
// 담당 칸은 구현 기준이다. 전체 플레이 흐름과 시스템 요구사항은 팀장으로서 정리했다.
const systemMap = {
  lead: "축을 누르면 하위 구조가, 노드를 누르면 담당과 코드가 열립니다. 전체 플레이 흐름과 요구사항은 팀장으로서 정리했고, 색은 구현 담당입니다.",
  teamOnlyNote: "구현은 팀원이 했습니다.",
  chainTitle: "전리품이 이어지는 흐름",
  mineNote: "같은 축 배치에서 직접 구현한 노드만 남겼습니다. 전투와 금지구역·탈출은 흐름과 통과 기준만 맞추고 구현은 팀원이 맡아 비워 두었습니다.",
  des: {
    1: "끊김 없이 이어지는 탐험",
    2: "QWER 스킬과 기본 공격으로 싸우는 전투",
    3: "좁혀 오는 지역이 동선을 보스 쪽으로 모은다",
    4: "위험을 감수해 얻은 전리품은 재산이다",
    5: "살아 돌아오면 전리품이 다음 탐험의 강함이 된다",
    6: "다음에 무엇을 챙겨 올지 정하게 하는 목표",
  },
  axes: [
    { id: "explore", title: "탐험", des: [1], nodes: ["zone", "spawn", "zoneApi", "sight"] },
    { id: "combat", title: "전투", des: [2], nodes: ["character", "monster"] },
    { id: "loot", title: "파밍", des: [4], nodes: ["lootTable", "itemMove"] },
    { id: "restricted", title: "금지구역·탈출", des: [3], nodes: ["restrictedZone", "hyperloop"] },
    { id: "store", title: "탈출 뒤 보관", des: [5], nodes: ["storage", "save"] },
    { id: "craft", title: "제작", des: [6], nodes: ["craftTree", "crafting"] },
  ],
  base: { id: "base", title: "기반", des: [], nodes: ["sceneUi", "dataLoad", "soundPool"] },
  feedback: { from: "craft", to: "explore", label: "만든 장비로 다음 탐험에 나선다" },
  nodes: {
    zone: { title: "지역 기반 Zone 활성화", owner: "mine", by: "본인", does: "현재 지역을 판정하고, 그 지역과 바로 옆 지역만 맵·몬스터·상자를 켜 둔다", code: "ZoneControllers/, Player/Core/PlayerRegionTracker.cs", codeNode: "zone-culling", caseId: "zone-culling" },
    spawn: { title: "몬스터·상자 스폰 배치", owner: "mine", by: "본인", does: "몬스터·상자 스폰 지점을 SQLite 데이터에서 불러와 배치한다", code: "DataBase/MonsterSpawnPointRepository.cs, DataBase/ItemContainerSpawnPointRepository.cs", caseId: "zone-culling" },
    hyperloop: { title: "하이퍼루프", owner: "team", by: "팀원", does: "하이퍼루프로 지역을 옮기고, 탈출 가능한 지역에서는 탈출한다", code: "비공개" },
    sight: { title: "안개·지붕·미니맵", owner: "team", by: "팀원", does: "시야 안개, 건물 지붕 가림, 미니맵", code: "비공개" },
    character: { title: "캐릭터 스킬·기본 공격·버프", owner: "team", by: "팀원", does: "QWER 스킬과 기본 공격, 버프", code: "비공개" },
    monster: { title: "몬스터·보스 AI", owner: "team", by: "팀원", does: "몬스터 행동과 체력 구간에 따라 바뀌는 보스 페이즈·패턴", code: "비공개" },
    restrictedZone: { title: "금지구역", owner: "team", by: "팀원", does: "시간이 지나면 지역이 금지구역이 되고, 들어가면 초읽기가 시작된다", code: "비공개" },
    zoneApi: { title: "Zone 상태 API", owner: "mine", by: "본인", does: "외부 기능이 Zone 내부를 몰라도 지역 상태를 바꾸고 구독하게 한다 (최종 금지구역은 지역 판정만 공유)", code: "ZoneControllers/ZoneController.cs", codeNode: "zone-state-api", caseId: "zone-culling" },
    lootTable: { title: "상자 루팅 테이블", owner: "mine", by: "본인", does: "상자 종류별 루팅 테이블에서 내용물을 굴린다", code: "Storage_Scripts/StorageLogic/LootTableSO.cs, LootRuntime.cs", caseId: "item-container" },
    itemMove: { title: "저장공간 이동 규칙", owner: "mine", by: "본인", does: "루팅창·인벤토리·창고·장비창 사이 이동·교체·퀵무브를 같은 규칙으로 검증한다", code: "Storage_Scripts/StorageLogic/IItemContainer.cs, UIItemMoveManager.cs", codeNode: "item-container-transaction", caseId: "item-container" },
    storage: { title: "창고·장비창", owner: "mine", by: "본인", does: "탈출 뒤 전리품을 보관하고 장비를 바꿔 낀다", code: "Storage_Scripts/, Equipment/", codeNode: "Storage", caseId: "item-container" },
    save: { title: "SQLite 저장·세이브 슬롯", owner: "mine", by: "본인", does: "정리한 인벤토리·창고·장비창을 세이브 슬롯에 저장하고 복원한다", code: "Core/SaveManager.cs, DataBase/StorageRepository.cs", codeNode: "storage-persistence", caseId: "item-container" },
    craftTree: { title: "재귀 제작 트리", owner: "mine", by: "본인", does: "상위 장비에서 최하위 재료까지의 관계와 보유 수량을 펼친다", code: "Craft/CraftTreeBuilder.cs, CraftTreeRenderer.cs", codeNode: "recursive-crafting-tree", caseId: "crafting-tree" },
    crafting: { title: "제작 처리", owner: "mine", by: "본인", does: "인벤토리·창고 수량으로 재료를 확인·차감하고 결과물을 지급한다", code: "Craft/CraftingService.cs", codeNode: "CraftingService", caseId: "crafting-tree" },
    sceneUi: { title: "씬 전환·UI 패널", owner: "mine", by: "본인", does: "씬마다 같은 순서로 종료·초기화·진입하고, 패널을 ID로 열고 닫는다", code: "Core/SceneController.cs, Core/NewUIManager.cs", codeNode: "scene-ui-lifecycle" },
    dataLoad: { title: "데이터 로드", owner: "mine", by: "본인", does: "아이템·스폰·저장 데이터를 SQLite에서 Repository로 읽는다", code: "DataBase/", codeNode: "GameRepositories" },
    soundPool: { title: "사운드·풀링", owner: "team", by: "팀원", does: "배경음·효과음·음성과 오브젝트 풀", code: "비공개" },
  },
  // 내가 맡은 부분 보기에서 그리는 연결(코드로 확인한 것만).
  chain: [
    ["zone", "zoneApi", ""],
    ["zone", "restrictedZone", "현재 지역 판정 공유"],
    ["lootTable", "itemMove", "상자 내용물이 루팅창으로"],
    ["itemMove", "storage", ""],
    ["storage", "save", "비어 있지 않은 칸만 저장"],
    ["storage", "crafting", "인벤토리·창고 수량 합산"],
    ["craftTree", "crafting", ""],
    ["crafting", "storage", "결과물은 인벤토리, 없으면 창고"],
  ],
};

// 탐색기 노드의 담당 표시. owner가 없으면 직접 구현이다.
const codeOwnerTag = {};

const treeGroups = [
  { title: "전체 구조", ids: ["overview"] },
  { title: "파트 1 · 탐험", ids: ["zone-culling", "zone-state-api", "PlayerRegionTracker", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "ZoneController", "Zone", "ZoneState"] },
  { title: "파트 2 · 파밍·보관 · 이동 규칙", ids: ["item-container-transaction", "IItemContainer", "UIItemMoveManager", "InventoryContainerAdapter", "StorageContainerAdapter", "TargetInventoryContainerAdapter", "EquipmentAdapter", "Storage", "StorageSlot"] },
  { title: "파트 2 · 파밍·보관 · 저장", ids: ["storage-persistence", "StorageData", "StorageRepository", "StorageItem", "DBLoader", "GameRepositories"] },
  { title: "파트 3 · 제작", ids: ["recursive-crafting-tree", "CraftTreeBuilder", "CraftTreeNode", "CraftTreeRenderer", "CraftingService", "CraftingStorageAdapter"] },
  { title: "그 밖의 코드 · 씬·UI 기반", ids: ["scene-ui-lifecycle", "SceneController", "GameSceneManager", "SceneEnterContext", "NewUIManager", "UIPanel", "UIPanelButton"] },
];

const ownerLabel = { mine: "직접 구현", both: "뼈대 직접 + 팀원", team: "팀원 구현" };
const mapState = { mode: "all", axis: null, node: null };

function mapAxisById(id) {
  if (id === systemMap.base.id) return systemMap.base;
  return systemMap.axes.find((axis) => axis.id === id) || null;
}

function mapDesText(list) {
  return list.map((n) => systemMap.des[n]).join(" · ");
}

function mapHash() {
  const parts = [mapState.axis, mapState.node].filter(Boolean);
  return mapState.mode === "mine" ? "#map=mine" : parts.length ? `#map=${parts.join("/")}` : "#systems";
}

function setMapHash() {
  writeHash(mapHash());
}

function renderSystemMap() {
  const root = els.systemMap;
  const { mode } = mapState;
  const axis = mapAxisById(mapState.axis);
  const node = mapState.node ? systemMap.nodes[mapState.node] : null;
  const crumbs = [`<button type="button" data-map-go="">${escapeHtml(projectName)}</button>`];
  if (mode === "all" && axis) crumbs.push(node ? `<button type="button" data-map-go="${axis.id}">${escapeHtml(axis.title)}</button>` : `<span>${escapeHtml(axis.title)}</span>`);
  if (mode === "all" && node) crumbs.push(`<span>${escapeHtml(node.title)}</span>`);

  let body = "";
  if (mode === "mine") body = renderMapMine();
  else if (node) body = renderMapNode(node);
  else if (axis) body = renderMapAxis(axis);
  else body = renderMapTop();

  root.innerHTML = `
    <div class="map-head">
      <div>
        <h2>한 판의 순서로 본 전체 구조</h2>
        <p class="map-lead">${escapeHtml(systemMap.lead)}</p>
      </div>
      <div class="map-modes" role="group" aria-label="보기 선택">
        <button type="button" data-map-mode="all" class="${mode === "all" ? "is-active" : ""}">전체 구조</button>
        <button type="button" data-map-mode="mine" class="${mode === "mine" ? "is-active" : ""}">내가 맡은 부분</button>
      </div>
    </div>
    ${mode === "all" ? `<nav class="map-crumb" aria-label="위치">${crumbs.join('<span aria-hidden="true">›</span>')}</nav>` : ""}
    ${body}
    <div class="map-legend">${Object.keys(ownerLabel).filter((owner) => Object.values(systemMap.nodes).some((n) => n.owner === owner)).map((owner) => `<span><i class="is-${owner}"></i>${ownerLabel[owner]}</span>`).join("")}</div>`;

  root.querySelectorAll("[data-map-mode]").forEach((button) => button.addEventListener("click", () => {
    mapState.mode = button.dataset.mapMode;
    mapState.axis = null;
    mapState.node = null;
    setMapHash();
    renderSystemMap();
  }));
  root.querySelectorAll("[data-map-go]").forEach((button) => button.addEventListener("click", () => {
    mapState.mode = "all";
    mapState.axis = button.dataset.mapGo || null;
    mapState.node = null;
    setMapHash();
    renderSystemMap();
  }));
  root.querySelectorAll("[data-map-node]").forEach((button) => button.addEventListener("click", () => {
    const [axisId, nodeId] = button.dataset.mapNode.split("/");
    mapState.mode = "all";
    mapState.axis = axisId;
    mapState.node = nodeId;
    setMapHash();
    renderSystemMap();
  }));
  root.querySelectorAll("[data-map-code]").forEach((button) => button.addEventListener("click", () => {
    setAppView("code", { resetNode: false });
    selectNode(button.dataset.mapCode, { preserveScroll: false });
  }));
  root.querySelectorAll("[data-map-case]").forEach((button) => button.addEventListener("click", () => selectCase(button.dataset.mapCase)));
}

function mapAxisCard(axis, index, onlyMine) {
  const ids = axis.nodes.filter((id) => !onlyMine || systemMap.nodes[id].owner !== "team");
  const mineCount = axis.nodes.filter((id) => systemMap.nodes[id].owner !== "team").length;
  const inner = onlyMine && !ids.length
    ? `<p>${escapeHtml(systemMap.teamOnlyNote)}</p>`
    : onlyMine
    ? `<ul>${ids.map((id) => `<li><button type="button" class="map-chip is-${systemMap.nodes[id].owner}" data-map-node="${axis.id}/${id}">${escapeHtml(systemMap.nodes[id].title)}</button></li>`).join("")}</ul>`
    : `<p>${escapeHtml(systemMap.des[axis.des[0]])}</p><small>하위 ${axis.nodes.length}개 · 직접 ${mineCount}개</small>`;
  const tag = onlyMine ? "div" : "button";
  const attrs = onlyMine ? "" : ` type="button" data-map-go="${axis.id}"`;
  return `<${tag} class="map-axis"${attrs}>
      <h3>${escapeHtml(axis.title)}</h3>
      ${inner}
    </${tag}>`;
}

function renderMapTop() {
  const base = systemMap.base;
  return `
    <div class="map-axes">${systemMap.axes.map((axis, i) => mapAxisCard(axis, i, false)).join("")}</div>
    <p class="map-feedback">↺ ${escapeHtml(mapAxisById(systemMap.feedback.from).title)} → ${escapeHtml(mapAxisById(systemMap.feedback.to).title)} · ${escapeHtml(systemMap.feedback.label)}</p>
    <div class="map-base">
      <span>${escapeHtml(base.title)}</span>
      ${base.nodes.map((id) => `<button type="button" class="map-chip is-${systemMap.nodes[id].owner}" data-map-node="${base.id}/${id}">${escapeHtml(systemMap.nodes[id].title)}</button>`).join("")}
    </div>`;
}

function renderMapAxis(axis) {
  const desLine = axis.des.length ? `<p class="map-des">노린 재미 · ${escapeHtml(mapDesText(axis.des))}</p>` : `<p class="map-des">모든 축을 받치는 뼈대</p>`;
  return `${desLine}
    <div class="map-nodes">${axis.nodes.map((id) => {
      const n = systemMap.nodes[id];
      return `<button type="button" class="map-node is-${n.owner}" data-map-node="${axis.id}/${id}">
          <h3>${escapeHtml(n.title)}</h3>
          <p>${escapeHtml(n.does)}</p>
          <small>${ownerLabel[n.owner]}</small>
        </button>`;
    }).join("")}</div>`;
}

function renderMapNode(n) {
  const axis = mapAxisById(mapState.axis);
  const actions = [
    n.caseId ? `<button type="button" class="case-cta" data-map-case="${n.caseId}">이 파트 읽기 · 기획부터 결과까지</button>` : "",
    n.codeNode && nodes[n.codeNode] ? `<button type="button" class="case-open" data-map-code="${n.codeNode}">구조와 코드 보기</button>` : "",
  ].join("");
  return `
    <article class="map-detail is-${n.owner}">
      <h3>${escapeHtml(n.title)} <small>${ownerLabel[n.owner]}</small></h3>
      <dl>
        <dt>하는 일</dt><dd>${escapeHtml(n.does)}</dd>
        <dt>구현</dt><dd>${escapeHtml(n.by)}</dd>
        <dt>노린 재미</dt><dd>${axis && axis.des.length ? escapeHtml(mapDesText(axis.des)) : "—"}</dd>
        <dt>코드</dt><dd><code>${escapeHtml(n.code)}</code></dd>
      </dl>
      ${actions ? `<div class="map-actions">${actions}</div>` : ""}
    </article>`;
}

function renderMapMine() {
  const axisOf = (id) => [...systemMap.axes, systemMap.base].find((axis) => axis.nodes.includes(id));
  const link = (id) => `<button type="button" class="map-chip is-${systemMap.nodes[id].owner}" data-map-node="${axisOf(id).id}/${id}">${escapeHtml(systemMap.nodes[id].title)}</button>`;
  return `
    <p class="map-des">${escapeHtml(systemMap.mineNote)}</p>
    <div class="map-axes is-mine">${systemMap.axes.map((axis, i) => mapAxisCard(axis, i, true)).join("")}</div>
    <section class="map-chain">
      <h3>${escapeHtml(systemMap.chainTitle)} · 코드로 확인한 연결</h3>
      <ol>${systemMap.chain.map(([from, to, note]) => `<li>${link(from)}<span aria-hidden="true">→</span>${link(to)}${note ? `<small>${escapeHtml(note)}</small>` : ""}</li>`).join("")}</ol>
    </section>
    <div class="map-base"><span>기반</span>${systemMap.base.nodes.map(link).join("")}</div>`;
}


const expandedTreeGroups = new Set();
let treeSearchQuery = "";

let currentNodeId = "overview";
let currentCaseId = null;
// 보고 있는 화면: "cases"(파트 목록) | "case"(파트 글) | "systems"(부록 지도) | "code"(부록 코드).
let currentView = "cases";
// 부록에서 "돌아가기"로 되돌아갈 마지막 파트.
let lastCaseId = null;
let currentCodeFiles = [];
let graphScale = 1;
let graphBaseSize = { width: 760, height: 420 };
const navStack = [];

const els = {
  layout: document.getElementById("layout"),
  caseHub: document.getElementById("case-hub"),
  systemMap: document.getElementById("system-map"),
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
      <p class="case-number">${escapeHtml(casePartLabel(item))}</p>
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
    : `<button type="button" class="case-open" data-case-list>파트 목록으로 →</button>`;

  els.caseDetail.hidden = false;
  els.caseDetail.innerHTML = `
    <header class="case-detail-head">
      <div>
        <p class="case-number">${escapeHtml(projectName.toUpperCase())} · ${escapeHtml(casePartLabel(item))}</p>
        <h2>${escapeHtml(item.title)}</h2>
        <p class="case-scope"><strong>이 파트에서 직접 만든 것</strong>${escapeHtml(item.scope)}</p>
      </div>
      <button type="button" class="case-back" data-case-list>파트 목록</button>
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
  if (currentCaseId) lastCaseId = currentCaseId;
  currentCaseId = null;
  currentView = view;
  els.layout.classList.remove("case-mode");
  els.layout.classList.toggle("map-mode", view === "systems");
  renderCaseDetail(null);
  els.caseHub.hidden = view !== "cases";
  els.systemMap.hidden = view !== "systems";
  els.layout.hidden = view === "cases";
  updateAppNavigation(view);
  renderAppendixBar();
  renderTree();
  if (view === "systems") renderSystemMap();
  // 부록의 전체 코드는 항상 전체 구조에서 시작한다. 지도에서 특정 코드로 갈 때만 resetNode:false.
  if (view === "code" && options.resetNode !== false) {
    navStack.length = 0;
    selectNode("overview", { pushHistory: false, preserveScroll: false, preserveCase: true });
  }
  if (options.updateHash !== false) writeHash(view === "systems" ? mapHash() : `#${view}`);
  resetScroll();
}

function selectCase(id, options = {}) {
  const item = getCase(id);
  if (!item) return;
  currentCaseId = item.id;
  lastCaseId = item.id;
  currentView = "case";
  els.layout.classList.add("case-mode");
  els.layout.classList.remove("map-mode");
  els.caseHub.hidden = true;
  els.layout.hidden = false;
  els.systemMap.hidden = true;
  updateAppNavigation("cases");
  renderCaseDetail(item);
  renderAppendixBar();
  renderTree();
  if (options.updateHash !== false) writeHash(`#case=${encodeURIComponent(item.id)}`);
  resetScroll();
  selectNode(item.nodeId, { pushHistory: false, preserveScroll: false, preserveCase: true });
}

// 부록 화면 맨 위 막대: 지금 위치와, 읽던 파트로 돌아가는 길.
function renderAppendixBar() {
  const labels = { systems: "전체 시스템 지도", code: "전체 코드" };
  const label = labels[currentView];
  els.appendixBar.hidden = !label;
  if (!label) {
    els.appendixBar.innerHTML = "";
    return;
  }
  const other = currentView === "systems" ? "code" : "systems";
  const back = getCase(lastCaseId);
  els.appendixBar.innerHTML = `
    <div class="appendix-where"><span>부록</span><strong>${label}</strong></div>
    <div class="appendix-actions">
      <button type="button" class="text-link-button" data-appendix-other>${labels[other]} →</button>
      <button type="button" class="appendix-back" data-appendix-back>${back ? `← ${escapeHtml(casePartLabel(back))}` : "← 내가 맡은 파트"}</button>
    </div>`;
  els.appendixBar.querySelector("[data-appendix-other]").addEventListener("click", () => setAppView(other));
  els.appendixBar.querySelector("[data-appendix-back]").addEventListener("click", () => {
    if (back) selectCase(back.id);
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

  // 위: 내가 맡은 파트(게임 흐름 순서). 아래: 부록. 전체 코드 트리는 부록 화면에서만 펼친다.
  addHeading("내가 맡은 파트");
  cases
    .filter((item) => !query || `${item.step} ${item.title}`.toLocaleLowerCase("ko-KR").includes(query))
    .forEach((item) => addItem(casePartLabel(item), () => selectCase(item.id), item.id === currentCaseId));

  addHeading("부록");
  addItem("전체 시스템 지도", () => setAppView("systems"), currentView === "systems", false);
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
    if (leavingCase) lastCaseId = currentCaseId;
    currentCaseId = null;
    els.layout.classList.remove("case-mode");
    renderCaseDetail(null);
    if (leavingCase) {
      currentView = "code";
      updateAppNavigation("code");
      renderAppendixBar();
      renderTree();
      writeHash("#code");
    }
  }
  const scrollState = captureScrollState();
  const shouldPushHistory = options.pushHistory !== false && currentNodeId && currentNodeId !== id;
  if (shouldPushHistory) navStack.push(currentNodeId);
  currentNodeId = id;
  updateBackButton();
  document.querySelectorAll(".tree-item[data-id]").forEach((item) => item.classList.toggle("active", item.dataset.id === id));
  els.title.textContent = node.title;
  els.summary.textContent = codeOwnerTag[node.owner] ? `${codeOwnerTag[node.owner].summary} · ${node.summary || ""}` : node.summary || "";
  els.intent.textContent = node.intent || "";
  els.issue.textContent = node.issue || "";
  els.final.textContent = node.final || "";
  els.next.textContent = node.next || "";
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
  escaped = escaped.replace(/\b(Vector2|Vector3|Quaternion|Transform|GameObject|NetworkObject|NetworkBehaviour|NetworkRunner|PlayerRef|List|Dictionary|HashSet)\b/g, '<span class="type">$1</span>');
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
  document.getElementById("theme-toggle").textContent = enabled ? "White" : "Black";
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
  const mapMatch = hash.match(/^#map=(.+)$/);
  if (hash === "#systems" || mapMatch) {
    const [first, second] = mapMatch ? mapMatch[1].split("/") : [];
    mapState.mode = first === "mine" ? "mine" : "all";
    mapState.axis = first && first !== "mine" && mapAxisById(first) ? first : null;
    mapState.node = mapState.axis && second && systemMap.nodes[second] ? second : null;
    setAppView("systems", { updateHash: false });
    return;
  }
  if (hash === "#code") {
    setAppView(hash.slice(1), { updateHash: false });
    return;
  }
  setAppView("cases", { updateHash: false });
}

renderCaseCards();
renderTree();
if (window.location.hash.startsWith("#case=")) openInitialView();
else selectNode("overview", { pushHistory: false, preserveScroll: false, preserveCase: true }).then(openInitialView);
window.addEventListener("popstate", openInitialView);
