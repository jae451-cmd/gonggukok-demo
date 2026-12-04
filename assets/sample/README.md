# 5차 예시 이미지

모두 Codex 내장 imagegen으로 2026-12-04 생성했다. 실물·판매자 제공 사진이 아니며 브랜드·로고·문자·워터마크를 요청하지 않았다. 타사 캡처는 생성 입력으로 사용하지 않았다. 생성 PNG를 Pillow로 640×640, WebP quality 80으로 변환했다. 이미지 의미를 바꾸는 합성·편집은 하지 않았다.

| 파일 | 내용 / 역할 | 크기 |
|---|---|---:|
| sample-feed.webp | 테라코타 식판·숟가락·크림 턱받이, 수유 카테고리 공통 연출 사진 | 38,374 bytes |
| cat-feed.webp | 젖병·식판·숟가락, 수유 그림 대체 | 25,020 bytes |
| cat-sleep.webp | 수면조끼·달 쿠션, 수면 그림 대체 | 22,288 bytes |
| cat-bath.webp | 욕조·타월·라벨 없는 용기, 목욕 그림 대체 | 30,596 bytes |
| cat-travel.webp | 유모차·외출 가방, 외출 그림 대체 | 41,044 bytes |
| cat-toys.webp | 쌓기 링·촉감 주사위, 발달 그림 대체 | 40,278 bytes |
| cat-mom.webp | 수유 상의·텀블러·파우치, 엄마템 그림 대체 | 29,634 bytes |

공통 생성 프롬프트: “Square warm editorial illustration, ivory background, dark brown hand drawn outlines, muted terracotta mustard cream fills, subtle paper texture, centered objects with generous margin, cozy baby calendar illustration style, no text no logo no watermark.” subject만 표의 내용으로 바꿨다. 수면은 “soft watercolor tactile paper texture”, 상품 사진은 “warm editorial realistic catalog photography, unbranded terracotta silicone divided baby plate, spoon and cream bib on ivory linen, soft natural window light”를 사용했다. 7장을 각각 별도 호출했다. 중단된 욕조·외출 생성은 다시 호출했다.

일러스트와 사진의 색 온도는 맞추되 질감은 다르다. 상품별 정확한 사진이 아직 없으므로 공통 카테고리 연출로 사용하고, 화면에는 모두 ‘연출 예시’를 표시한다. 원본은 Codex generated_images에 남아 있으며 프로젝트는 이 WebP 파일들만 참조한다. 실서비스 연결 때는 셀러가 허락한 상품별 이미지로 바꿔야 한다.
