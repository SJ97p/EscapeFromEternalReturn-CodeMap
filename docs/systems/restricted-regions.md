# 금지구역과 탈출할 수 있는 지역

시간이 지날수록 머물 수 없는 지역이 늘어납니다. 플레이어는 더 챙길지 지금 나갈지 골라야 합니다. 어디가 금지구역이고 어디서 탈출할 수 있는지는 `RegionRestrictions` 한 곳이 답합니다.

금지구역과 탈출의 규칙은 팀원이 구현했습니다. 규칙을 한 클래스로 모은 것은 직접 했습니다.

## 누가 묻고 누가 듣나

```mermaid
flowchart TD
    Scene[InGameSceneController] -->|만들고 거둠| Rules[RegionRestrictions]
    Time[낮·밤·새벽] -->|단계가 바뀜| Rules
    Rules -->|금지구역인지 답함| Countdown[버틸 시간]
    Rules -->|금지구역인지 답함| Voice[지역 음성]
    Rules -->|탈출할 수 있는지 답함| Hyperloop[하이퍼루프]
    Rules -->|늘어난 금지구역을 알림| Map[지도]
```

| 기능 | 묻거나 듣는 것 | 플레이어에게 보이는 일 |
| --- | --- | --- |
| 버틸 시간 | `IsRestricted` | 금지구역에 있으면 시간이 줄고, 다 쓰면 죽습니다 |
| 지역 음성 | `IsRestricted` | 금지구역에 들어가면 그에 맞는 음성이 나옵니다 |
| 하이퍼루프 | `IsEscapable` | 탈출할 수 있는 지역이면 로비로 나가는 메뉴가 열립니다 |
| 지도 | `IsRestricted`, `OnZoneStateChanged` | 금지구역이 붉게 칠해집니다 |

금지구역 목록은 `RegionRestrictions`에만 있습니다. 버틸 시간, 지역 음성, 하이퍼루프는 필요할 때마다 묻고, 지도는 바뀌었다는 알림을 받아 색을 바꿉니다.

## 정하는 규칙

1. 탐험이 시작되면 탈출할 수 있는 지역 다섯 곳을 무작위로 뽑습니다.
2. 낮, 밤, 새벽이 바뀔 때마다 금지구역을 한 곳씩 무작위로 늘립니다. 마지막 한 곳은 남겨 둡니다.
3. 연구소는 금지구역도, 탈출할 수 있는 지역도 되지 않습니다.
4. 탐험이 끝나면 상태를 거둡니다. 다음 탐험은 새로 시작합니다.

겹치지 않게 뽑는 계산은 `Core`의 `RandomSubset`이 맡습니다. 지역 수와 늘리는 수는 탐험 씬의 `InGameSceneController`에서 정합니다.

## 지역 활성화와 나눈 까닭

[지역 활성화](zone-culling.md)는 맵을 켜고 끄는 일이고, 금지구역은 그곳에 머물 수 있는지를 정하는 일입니다. 둘은 지역 이름과 플레이어의 현재 지역만 함께 씁니다. 멀어서 꺼진 지역도 금지구역이 될 수 있고, 금지구역도 가까이 가면 켜집니다.

## 남은 한계

- 곧 금지될 지역을 미리 알리는 경고는 이름과 지도 색만 있고, 실제로 알리는 코드가 없습니다.
- 탈출할 수 있는 지역도 금지구역으로 뽑힐 수 있습니다.

## 코드

- [RegionRestrictions](../../src/Assets/00_Scripts/Exploration/Zones/RegionRestrictions.cs): 규칙과 답
- [ZoneState](../../src/Assets/00_Scripts/Exploration/Zones/ZoneState.cs): 지역 상태의 이름
- [RestrictedZoneCountdown](../../src/Assets/00_Scripts/Exploration/Zones/RestrictedZoneCountdown.cs): 버틸 시간
- [InGameSceneController](../../src/Assets/00_Scripts/Scenes/Controllers/InGameSceneController.cs): 만들고 거두는 곳, 단계가 바뀔 때 금지구역을 늘리도록 잇는 곳

하이퍼루프, 지역 음성, 지도 코드는 공개 범위에 넣지 않았습니다.
