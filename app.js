const repoBase = "https://github.com/sj97p/EscapeFromEternalReturn-CodeMap/blob/main/";

const evidence = {
  sceneLifecycle: {
    src: "assets/evidence/scene-lifecycle.gif",
    caption:
      "씬 전환 흐름을 Exit -> LoadSceneAsync -> Initialize(context) -> Enter 순서로 통일해, 씬이 늘어나도 동일한 진입/종료 규칙을 유지하도록 구성했습니다.",
  },
  uiRegistry: {
    src: "assets/evidence/ui-panel-registry.gif",
    caption:
      "UIPanelId 기반 레지스트리로 UI 호출 방식을 통일해, 새 패널이 추가되어도 동일한 방식으로 열기/닫기/토글이 가능하도록 설계했습니다.",
  },
  craftingTree: {
    src: "assets/evidence/crafting-tree.gif",
    caption:
      "ScriptableObject 레시피로 전체 재료 트리를 먼저 만들고, UI는 완성된 CraftTreeNode 구조를 출력하도록 분리했습니다.",
  },
  itemContainer: {
    src: "assets/evidence/item-container-transaction.gif",
    caption:
      "서로 다른 저장소를 Adapter로 공통 컨테이너 규격에 맞추고, 이동 요청은 중앙 매니저에서 검증 후 Commit되도록 구성해 데이터 무결성을 우선했습니다.",
  },
  zoneCulling: {
    src: "assets/evidence/zone-culling.gif",
    caption:
      "PlayerRegionTracker가 현재 Region을 감지하면, ZoneController가 RegionGraph를 기준으로 현재 지역과 인접 지역만 ActiveZone으로 유지합니다.",
  },
  zoneCpu: {
    src: "assets/evidence/zone-cpu-result.png",
    caption:
      "Zone Culling 적용 후 평균 CPU 사용량은 약 4.75ms에서 2.75ms로 감소했으며, 평균 기준 약 42.1% 개선을 확인했습니다.",
  },
};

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

const treeGroups = [
  { title: "핵심 시스템", ids: ["overview", "scene-ui-lifecycle", "recursive-crafting-tree", "item-container-transaction", "storage-persistence", "zone-culling", "zone-state-api"] },
  { title: "씬·UI 클래스", ids: ["SceneController", "GameSceneManager", "SceneEnterContext", "NewUIManager", "UIPanel", "UIPanelButton"] },
  { title: "제작 시스템 클래스", ids: ["CraftTreeBuilder", "CraftTreeNode", "CraftTreeRenderer", "CraftingService", "CraftingStorageAdapter"] },
  { title: "아이템 컨테이너 클래스", ids: ["IItemContainer", "UIItemMoveManager", "InventoryContainerAdapter", "StorageContainerAdapter", "TargetInventoryContainerAdapter", "EquipmentAdapter", "Storage", "StorageSlot"] },
  { title: "저장·지역 관리 클래스", ids: ["StorageData", "StorageRepository", "StorageItem", "DBLoader", "GameRepositories", "PlayerRegionTracker", "RegionGraph", "RegionNodeData", "RegionZoneEntry", "ZoneController", "Zone", "ZoneState"] },
];

let selectedId = "overview";
const navigationStack = [];
let renderVersion = 0;
let codeReady;
let activeMediaButton;

window.selectNode = (id, options = {}) => {
  if (!nodes[id]) return;
  const shouldPush = options.push !== false;
  if (shouldPush && selectedId !== id) {
    navigationStack.push(selectedId);
    if (navigationStack.length > 40) navigationStack.shift();
  }
  selectedId = id;
  render();
};

function goBack() {
  const previousId = navigationStack.pop();
  if (!previousId) return;
  selectNode(previousId, { push: false });
}

function system(config) {
  return { kind: "System", ...config };
}

function cls({ title, annotation, links = [], members, ...details }) {
  const declaration = [annotation && `<<${annotation}>>`, ...members.map(({ sig }) => sig)].filter(Boolean);
  const classBlock = declaration.length ? [`class ${title} {`, ...declaration, "}"] : [`class ${title}`];
  const graph = ["classDiagram", ...classBlock, ...links].join("\n");
  return { kind: "Class", title, intent: "", ...details, annotation, members, graph };
}

function renderTree() {
  const tree = document.querySelector("#tree");
  tree.innerHTML = "";

  for (const group of treeGroups) {
    const wrapper = document.createElement("div");
    wrapper.className = "tree-group";

    const title = document.createElement("div");
    title.className = "tree-title";
    title.textContent = group.title;
    wrapper.append(title);

    for (const id of group.ids) {
      const item = nodes[id];
      if (!item) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `tree-item ${item.kind === "Class" ? "child" : ""}`;
      button.textContent = item.title;
      button.dataset.nodeId = id;
      button.addEventListener("click", () => selectNode(id));
      wrapper.append(button);
    }

    tree.append(wrapper);
  }
}

async function renderGraph(node, version) {
  const graph = document.querySelector("#graph");
  graph.className = "mermaid";
  graph.textContent = "";

  if (!window.mermaid) {
    renderFallbackGraph(node);
    return;
  }

  try {
    const { svg, bindFunctions } = await window.mermaid.render(`codemap-graph-${version}`, node.graph);
    if (version !== renderVersion) return;
    graph.innerHTML = svg;
    bindFunctions?.(graph);
    normalizeGraphLabelCase(node);
    attachGraphNodeClicks(node);
    attachGraphMethodClicks(node);
  } catch (error) {
    if (version === renderVersion) renderFallbackGraph(node, error.message);
  }
}

function attachGraphNodeClicks(node) {
  const graph = document.querySelector("#graph");
  const svg = graph.querySelector("svg");
  if (!svg) return;

  const targets = getGraphClickTargets(node);
  const textNodes = [...svg.querySelectorAll("text, tspan, span")];

  for (const target of targets) {
    for (const textNode of textNodes) {
      if (!isGraphLabelMatch(textNode.textContent, target.label)) continue;

      const clickable = textNode.closest("g.node, g.classGroup, g.cluster, g") || textNode;
      clickable.classList.add("graph-clickable");
      clickable.setAttribute("role", "button");
      clickable.setAttribute("tabindex", "0");
      clickable.setAttribute("aria-label", `${target.label} 열기`);
      clickable.addEventListener("click", (event) => {
        event.stopPropagation();
        selectNode(target.id);
      });
      clickable.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        selectNode(target.id);
      });
    }
  }
}

function attachGraphMethodClicks(node) {
  const graph = document.querySelector("#graph");
  const svg = graph.querySelector("svg");
  if (!svg || !node.source) return;

  const methods = getGraphMethods(node);
  if (!methods.length) return;

  const textNodes = [...svg.querySelectorAll("text, tspan, span.nodeLabel")];
  for (const method of methods) {
    for (const textNode of textNodes) {
      if (textNode.children.length) continue;
      const text = normalizeLabel(textNode.textContent);
      if (!new RegExp(`^([+\\-#~]\\s*)?${escapeRegExp(method)}\\s*\\(`).test(text)) continue;

      textNode.classList.add("graph-method-clickable");
      textNode.setAttribute("role", "button");
      textNode.setAttribute("tabindex", "0");
      textNode.setAttribute("aria-label", `${method} 선언으로 이동`);
      textNode.addEventListener("click", (event) => {
        event.stopPropagation();
        jumpToMethod(method);
      });
      textNode.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        jumpToMethod(method);
      });
    }
  }
}

function normalizeGraphLabelCase(node) {
  const graph = document.querySelector("#graph");
  const svg = graph.querySelector("svg");
  if (!svg) return;

  const labels = getGraphLabels(node);
  const textNodes = [...svg.querySelectorAll("text, tspan, span.nodeLabel")];

  for (const textNode of textNodes) {
    const current = normalizeLabel(textNode.textContent);
    const match = labels.find((label) => current === normalizeLabel(label).toUpperCase());
    if (match && textNode.children.length === 0) {
      textNode.textContent = match;
    }
  }
}

function getGraphClickTargets(node) {
  const ids = new Set([selectedId, ...(node.classes || [])]);
  for (const target of getMermaidClickTargets(node)) {
    if (nodes[target.id]) ids.add(target.id);
  }

  const targets = [...ids]
    .filter((id) => nodes[id])
    .map((id) => ({ id, label: nodes[id].title }));

  for (const target of getMermaidClickTargets(node)) {
    if (nodes[target.id]) targets.push(target);
  }

  return dedupeTargets(targets);
}

function getGraphLabels(node) {
  const labels = new Set();
  if (node?.title) labels.add(node.title);
  for (const target of getGraphClickTargets(node)) labels.add(target.label);

  const labelPattern = /\["([^"]+)"\]/g;
  for (const match of node.graph.matchAll(labelPattern)) {
    labels.add(match[1]);
  }

  return [...labels];
}

function getMermaidClickTargets(node) {
  const labelsByKey = new Map();
  const nodePattern = /(\w+)\["([^"]+)"\]/g;
  for (const match of node.graph.matchAll(nodePattern)) {
    labelsByKey.set(match[1], match[2]);
  }

  const clickTargets = [];
  const clickPattern = /click\s+(\w+)\s+call\s+selectNode\("([^"]+)"\)/g;
  for (const match of node.graph.matchAll(clickPattern)) {
    const label = labelsByKey.get(match[1]) || nodes[match[2]]?.title;
    if (label) clickTargets.push({ id: match[2], label });
  }

  return clickTargets;
}

function dedupeTargets(targets) {
  const seen = new Set();
  return targets.filter((target) => {
    const key = `${target.id}:${target.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isGraphLabelMatch(actual, expected) {
  return normalizeLabel(actual) === normalizeLabel(expected);
}

function normalizeLabel(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function renderFallbackGraph(node, message = "") {
  const graph = document.querySelector("#graph");
  graph.className = "fallback-graph";
  graph.innerHTML = "";

  if (message) {
    const note = document.createElement("div");
    note.className = "fallback-node";
    note.innerHTML = `<strong>다이어그램을 표시할 수 없습니다</strong><span>${escapeHtml(message)}</span>`;
    graph.append(note);
  }

  for (const id of node.classes || []) {
    const item = nodes[id];
    if (!item) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fallback-node";
    button.innerHTML = `<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.summary || item.kind)}</span>`;
    button.addEventListener("click", () => selectNode(id));
    graph.append(button);
  }
}

async function loadCodePreview(node, version) {
  const preview = document.querySelector("#code-preview");
  const link = document.querySelector("#code-link");
  renderMethodChips([]);

  if (!node.source) {
    preview.textContent = "핵심 클래스에서 항목을 선택하면 코드가 표시됩니다.";
    link.href = node.doc ? repoBase + node.doc : "https://github.com/SJ97p/EscapeFromEternalReturn-CodeMap";
    link.textContent = node.doc ? "문서 열기" : "GitHub";
    return;
  }

  link.href = repoBase + node.source;
  link.textContent = node.title === "StorageData" ? "사용처 열기" : "원본 파일 열기";
  preview.textContent = "코드를 불러오는 중입니다.";

  try {
    const response = await fetch(encodeURI(node.source));
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const text = await response.text();
    if (version !== renderVersion) return;
    renderCodePreview(text);
    renderMethodChips(getGraphMethods(node));
  } catch (error) {
    if (version !== renderVersion) return;
    preview.textContent = `${node.source}\n\n코드를 불러오지 못했습니다 (${error.message}). 링크에서 파일을 확인할 수 있습니다.`;
  }
}

function renderMethodChips(methods) {
  const container = document.querySelector("#code-methods");
  container.innerHTML = "";

  for (const method of methods) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "method-chip";
    button.textContent = method;
    button.addEventListener("click", () => jumpToMethod(method));
    container.append(button);
  }
}

function renderCodePreview(text) {
  const preview = document.querySelector("#code-preview");
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  preview.innerHTML = lines
    .map((line, index) => {
      const lineNumber = index + 1;
      return `<span class="code-line" data-line="${lineNumber}"><span class="line-number">${lineNumber}</span><span class="line-code">${highlightCSharp(line) || " "}</span></span>`;
    })
    .join("");
}

async function jumpToMethod(methodName) {
  const version = renderVersion;
  await codeReady;
  if (version !== renderVersion) return;
  const preview = document.querySelector("#code-preview");
  const line = findMethodLine(methodName);
  if (!line) return;

  preview.querySelectorAll(".active-line").forEach((item) => item.classList.remove("active-line"));
  const target = preview.querySelector(`[data-line="${line}"]`);
  if (!target) return;

  target.classList.add("active-line");
  target.scrollIntoView({ block: "center", behavior: "smooth" });

  window.setTimeout(() => {
    target.classList.remove("active-line");
  }, 1800);
}

function findMethodLine(name) {
  const rows = [...document.querySelectorAll("#code-preview .code-line")];
  const lines = rows.map((row) => row.querySelector(".line-code").textContent);
  const codeLines = lines.join("\n").replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    (token) => token.replace(/[^\n]/g, " ")
  ).split("\n");
  const escaped = escapeRegExp(name);
  const typedMember = new RegExp(`^(?:\\[[^\\]]*\\]\\s*)*(?:[\\w<>,.\\[\\]?]+\\s+)+${escaped}\\s*(?:<[^>]+>)?\\s*(?:\\(|\\{|=>|;|=(?!=))`);
  const enumMember = new RegExp(`^${escaped}\\s*(?:,|=|$)`);
  const isEnum = nodes[selectedId]?.annotation === "enumeration";
  const declaration = codeLines.findIndex((line) => {
    const text = line.trim();
    if (/^(?:return|if|else|var|await|new|throw|yield|case|using|foreach|for|while|switch)\b/.test(text)) return false;
    return isEnum ? enumMember.test(text) : typedMember.test(text);
  });
  if (declaration >= 0) return declaration + 1;

  const occurrence = new RegExp(`\\b${escaped}\\b`);
  return lines.findIndex((line) => occurrence.test(line)) + 1;
}

function memberName(sig) {
  return sig.slice(1).split("(")[0].trim().split(/\s+/).at(-1);
}

function getGraphMethods(node) {
  return [...new Set((node.members || []).filter(({ sig }) => sig.includes("(")).map(({ sig }) => memberName(sig)))];
}

function highlightCSharp(line) {
  const keywordPattern =
    /\b(abstract|as|base|bool|break|case|catch|class|const|continue|default|delegate|do|else|enum|event|false|finally|float|for|foreach|get|if|in|int|interface|internal|is|namespace|new|null|object|out|override|private|protected|public|readonly|return|set|static|string|struct|switch|this|throw|true|try|typeof|using|var|virtual|void|while)\b/;
  const tokenPattern =
    /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[A-Za-z_][A-Za-z0-9_]*(?=\s*\()|\b(abstract|as|base|bool|break|case|catch|class|const|continue|default|delegate|do|else|enum|event|false|finally|float|for|foreach|get|if|in|int|interface|internal|is|namespace|new|null|object|out|override|private|protected|public|readonly|return|set|static|string|struct|switch|this|throw|true|try|typeof|using|var|virtual|void|while)\b/g;

  let html = "";
  let cursor = 0;

  for (const match of line.matchAll(tokenPattern)) {
    const token = match[0];
    html += escapeHtml(line.slice(cursor, match.index));
    html += wrapCodeToken(token, keywordPattern);
    cursor = match.index + token.length;
  }

  html += escapeHtml(line.slice(cursor));
  return html;
}

function wrapCodeToken(token, keywordPattern) {
  const escaped = escapeHtml(token);
  if (token.startsWith("//")) return `<span class="tok-comment">${escaped}</span>`;
  if (token.startsWith('"') || token.startsWith("'")) return `<span class="tok-string">${escaped}</span>`;
  if (/^\d/.test(token)) return `<span class="tok-number">${escaped}</span>`;
  if (keywordPattern.test(token)) return `<span class="tok-keyword">${escaped}</span>`;
  if (/^[A-Z]/.test(token)) return `<span class="tok-type">${escaped}</span>`;
  return `<span class="tok-method">${escaped}</span>`;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function render() {
  const version = ++renderVersion;
  const node = nodes[selectedId] || nodes.overview;
  const kind = node.kind === "Class" ? "클래스" : "시스템";

  document.querySelector("#scope-label").textContent = kind;
  document.querySelector("#graph-title").textContent = node.title;
  document.querySelector("#breadcrumbs").textContent = selectedId === "overview" ? "전체 구조" : `${kind} / ${node.title}`;
  document.querySelector("#detail-kind").textContent = kind;
  document.querySelector("#detail-title").textContent = node.title;
  document.querySelector("#detail-summary").textContent = node.summary;
  document.querySelector(".detail-panel").classList.toggle("is-system", node.kind === "System");
  for (const [id, value] of [
    ["detail-problem", node.intent],
    ["detail-solution", node.decision],
    ["detail-final", node.final],
    ["detail-next", node.next],
  ]) {
    const paragraph = document.getElementById(id);
    paragraph.textContent = value || "";
    paragraph.closest("section").hidden = !value;
  }
  document.querySelector("#graph-back").disabled = navigationStack.length === 0;

  document.querySelectorAll(".tree-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.nodeId === selectedId);
  });

  renderEvidence(node.evidence || []);
  renderClassList(node.classes || []);
  renderMembers(node);
  codeReady = loadCodePreview(node, version);
  renderGraph(node, version);
}

function mediaOf(item) {
  if (!item.src.endsWith(".gif")) return { poster: item.src, video: "" };
  const base = item.src.replace("assets/evidence/", "assets/evidence/media/").slice(0, -4);
  return { poster: `${base}.jpg`, video: `${base}.mp4` };
}

function renderEvidence(items) {
  const shell = document.getElementById("app-shell");
  const heroKey = shell.dataset.heroMedia;
  const visibleItems = items.filter((item) => item !== evidence[heroKey]);
  const list = document.querySelector("#evidence-list");
  document.querySelector("#evidence-section").hidden = visibleItems.length === 0;
  document.querySelector("#evidence-heading").textContent = shell.classList.contains("case-mode") ? "추가 실행 화면" : "실행 화면";
  list.innerHTML = "";

  for (const item of visibleItems) {
    const media = mediaOf(item);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "evidence-card";
    card.innerHTML = `<img src="${escapeHtml(media.poster)}" alt="" loading="lazy">${media.video ? '<span class="play-badge">▶ 재생</span>' : ""}<span class="evidence-caption">${escapeHtml(item.caption)}</span>`;
    card.addEventListener("click", () => openMediaModal(item, card));
    list.append(card);
  }
}

function renderMembers(node) {
  const list = document.getElementById("member-list");
  const members = node.members || [];
  document.getElementById("member-section").hidden = members.length === 0;
  list.innerHTML = "";

  for (const { sig, desc } of members) {
    const row = document.createElement("tr");
    const type = sig.includes("(") ? "함수" : node.annotation === "enumeration" ? "열거형 값" : "필드·속성";
    const displaySignature = sig.replace(/~([^~]+)~/g, "<$1>");
    row.innerHTML = `<th scope="row"><button type="button" class="member-jump"><span>${type}</span><code>${escapeHtml(displaySignature)}</code></button></th><td>${escapeHtml(desc)}</td>`;
    row.querySelector("button").addEventListener("click", () => jumpToMethod(memberName(sig)));
    list.append(row);
  }
}

function renderClassList(classNames) {
  const classList = document.querySelector("#class-list");
  classList.innerHTML = "";
  document.querySelector("#class-section").hidden = !classNames.some((id) => nodes[id]);

  for (const className of classNames) {
    const target = nodes[className];
    if (!target) continue;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = target.title;
    chip.addEventListener("click", () => selectNode(className));
    classList.append(chip);
  }
}

function openMediaModal(item, trigger) {
  closeMediaModal();
  const modal = document.querySelector("#media-modal");
  const image = document.querySelector("#modal-image");
  const video = document.querySelector("#modal-video");
  const media = mediaOf(item);
  image.hidden = Boolean(media.video);
  video.hidden = !media.video;
  document.querySelector("#modal-caption").textContent = item.caption;
  if (media.video) {
    video.poster = media.poster;
    video.src = media.video;
  } else {
    image.src = media.poster;
    image.alt = item.caption;
  }
  activeMediaButton = trigger;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.querySelector("#modal-close").focus();
  if (media.video) video.play().catch(() => {});
}

function closeMediaModal() {
  const modal = document.querySelector("#media-modal");
  if (!modal.classList.contains("open")) return;
  const image = document.querySelector("#modal-image");
  const video = document.querySelector("#modal-video");
  if (!video.hidden) {
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load();
  }
  image.removeAttribute("src");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  activeMediaButton?.focus();
  activeMediaButton = undefined;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function initResizableLayout() {
  const shell = document.querySelector("#app-shell");
  if (!shell) return;

  const saved = readSavedLayout();
  if (saved) applyLayout(saved);

  document.querySelectorAll("[data-resizer]").forEach((handle) => {
    handle.addEventListener("pointerdown", (event) => {
      if (window.matchMedia("(max-width: 1100px)").matches) return;

      const type = handle.dataset.resizer;
      const canvas = document.querySelector(".canvas-panel");
      const detail = document.querySelector(".detail-panel");
      const code = document.querySelector(".code-panel");
      const start = {
        x: event.clientX,
        graph: canvas.getBoundingClientRect().width,
        detail: detail.getBoundingClientRect().width,
        code: code.getBoundingClientRect().width,
      };

      handle.classList.add("active");
      document.body.classList.add("resizing");
      handle.setPointerCapture(event.pointerId);

      const move = (moveEvent) => {
        const delta = moveEvent.clientX - start.x;
        const next = { graph: start.graph, detail: start.detail, code: start.code };

        if (type === "graph-detail") {
          next.graph = clamp(start.graph + delta, 260, start.graph + start.detail - 280);
          next.detail = start.graph + start.detail - next.graph;
        } else {
          next.detail = clamp(start.detail + delta, 280, start.detail + start.code - 280);
          next.code = start.detail + start.code - next.detail;
        }

        applyLayout(next);
      };

      const stop = () => {
        handle.classList.remove("active");
        document.body.classList.remove("resizing");
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", stop);
        handle.removeEventListener("pointercancel", stop);
        saveCurrentLayout();
      };

      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", stop);
      handle.addEventListener("pointercancel", stop);
    });

    handle.addEventListener("dblclick", () => {
      localStorage.removeItem("codeMapLayout");
      shell.style.removeProperty("--graph-col");
      shell.style.removeProperty("--detail-col");
      shell.style.removeProperty("--code-col");
    });
  });
}

function applyLayout({ graph, detail, code }) {
  const shell = document.querySelector("#app-shell");
  shell.style.setProperty("--graph-col", `${Math.round(graph)}px`);
  shell.style.setProperty("--detail-col", `${Math.round(detail)}px`);
  shell.style.setProperty("--code-col", `${Math.round(code)}px`);
}

function saveCurrentLayout() {
  const canvas = document.querySelector(".canvas-panel");
  const detail = document.querySelector(".detail-panel");
  const code = document.querySelector(".code-panel");
  const layout = {
    graph: Math.round(canvas.getBoundingClientRect().width),
    detail: Math.round(detail.getBoundingClientRect().width),
    code: Math.round(code.getBoundingClientRect().width),
  };
  localStorage.setItem("codeMapLayout", JSON.stringify(layout));
}

function readSavedLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem("codeMapLayout"));
    if (!saved?.graph || !saved?.detail || !saved?.code) return null;
    return saved;
  } catch {
    return null;
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

document.querySelector("#reset-view").addEventListener("click", () => selectNode("overview"));
document.querySelector("#graph-back").addEventListener("click", goBack);
document.querySelector("#modal-close").addEventListener("click", closeMediaModal);
document.querySelector("#media-modal").addEventListener("click", (event) => {
  if (event.target.id === "media-modal") closeMediaModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMediaModal();
});

window.mermaid?.initialize({
  startOnLoad: false,
  securityLevel: "loose",
  theme: "base",
  themeVariables: {
    primaryColor: "#e8f1ff",
    primaryTextColor: "#17202e",
    primaryBorderColor: "#2166c2",
    lineColor: "#667085",
    secondaryColor: "#e8f7f4",
    tertiaryColor: "#fff7ed",
    fontFamily: "Segoe UI, Noto Sans KR, Arial",
  },
});

initResizableLayout();
renderTree();
render();
