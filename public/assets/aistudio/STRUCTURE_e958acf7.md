# Структура проекта Holo-Track / Kyber Zona

Это **статический сайт** (чистые HTML + JS, без сборки, без npm). Работает на GitHub Pages.
Все пути в коде **относительные** — поэтому файлы должны лежать именно в таких папках.

## Правило превращения плоских имён в пути

В репозиторий файлы загружены **плоско**, в корень. Двойное подчёркивание `__` в имени = символ папки:

`assets__js__menu.js`  →  `assets/js/menu.js`
`game__assets__js__lib__get_libs.sh`  →  `game/assets/js/lib/get_libs.sh`

Файлы без `__` в имени (`index.html`, `.nojekyll`) остаются в корне как есть.

## Итоговое дерево

```
holo-track/                         (корень репозитория)
├── index.html                      главное меню / лобби / запуск игры
├── .nojekyll                       пустой файл (нужен GitHub Pages)
├── assets/
│   ├── images/                     картинки меню, иконки, kyber_lights.webp (табло стартовых огней)
│   │   └── btn/                    кнопки управления
│   └── js/                         скрипты меню: menu, lobby, net, racenet, kyber_lights, lockon, rec, setup, holo-skin, tap
└── game/                           игровой движок
    ├── index.html                  страница движка (открывается внутри меню в iframe)
    ├── drone.html  editor.html  view.html  get_libs.html
    ├── README.txt
    └── assets/
        ├── css/style.css
        ├── data/                   cyber_city.webp, cyber_girl.webp, fountain_holo.png, starter_anim.json
        ├── images/panel.webp
        ├── js/                     game, sim, mods, track, city, sky, sky_light, weapons, editor, view, drone_src, panel_img
        │   └── lib/                get_libs.bat, get_libs.sh
        └── models/                 ← сюда ты вручную кладёшь .glb (см. ниже)
            ├── README.txt
            └── sity/               layout.json, list.json
```

## Таблица: какой файл куда (71 файлов)

| Плоское имя (сейчас в корне) | Куда положить |
|---|---|
| `.nojekyll` | `.nojekyll` |
| `assets__images__back.webp` | `assets/images/back.webp` |
| `assets__images__blue.webp` | `assets/images/blue.webp` |
| `assets__images__blue_w.webp` | `assets/images/blue_w.webp` |
| `assets__images__btn__base.webp` | `assets/images/btn/base.webp` |
| `assets__images__btn__brake.webp` | `assets/images/btn/brake.webp` |
| `assets__images__btn__down.webp` | `assets/images/btn/down.webp` |
| `assets__images__btn__fire.webp` | `assets/images/btn/fire.webp` |
| `assets__images__btn__left.webp` | `assets/images/btn/left.webp` |
| `assets__images__btn__nitro.webp` | `assets/images/btn/nitro.webp` |
| `assets__images__btn__right.webp` | `assets/images/btn/right.webp` |
| `assets__images__btn__thumb.webp` | `assets/images/btn/thumb.webp` |
| `assets__images__btn__up.webp` | `assets/images/btn/up.webp` |
| `assets__images__charge.png` | `assets/images/charge.png` |
| `assets__images__city.webp` | `assets/images/city.webp` |
| `assets__images__energy.png` | `assets/images/energy.png` |
| `assets__images__holo.png` | `assets/images/holo.png` |
| `assets__images__kyber_lights.webp` | `assets/images/kyber_lights.webp` |
| `assets__images__laser.png` | `assets/images/laser.png` |
| `assets__images__laser.webp` | `assets/images/laser.webp` |
| `assets__images__oil.png` | `assets/images/oil.png` |
| `assets__images__oil.webp` | `assets/images/oil.webp` |
| `assets__images__rider.webp` | `assets/images/rider.webp` |
| `assets__images__rocket.png` | `assets/images/rocket.png` |
| `assets__images__rocket.webp` | `assets/images/rocket.webp` |
| `assets__images__shield.png` | `assets/images/shield.png` |
| `assets__images__shield.webp` | `assets/images/shield.webp` |
| `assets__images__splash.webp` | `assets/images/splash.webp` |
| `assets__images__splash_w.webp` | `assets/images/splash_w.webp` |
| `assets__images__violet.webp` | `assets/images/violet.webp` |
| `assets__images__violet_w.webp` | `assets/images/violet_w.webp` |
| `assets__js__holo-skin.js` | `assets/js/holo-skin.js` |
| `assets__js__kyber_lights.js` | `assets/js/kyber_lights.js` |
| `assets__js__lobby.js` | `assets/js/lobby.js` |
| `assets__js__lockon.js` | `assets/js/lockon.js` |
| `assets__js__menu.js` | `assets/js/menu.js` |
| `assets__js__net.js` | `assets/js/net.js` |
| `assets__js__racenet.js` | `assets/js/racenet.js` |
| `assets__js__rec.js` | `assets/js/rec.js` |
| `assets__js__setup.js` | `assets/js/setup.js` |
| `assets__js__tap.js` | `assets/js/tap.js` |
| `game__README.txt` | `game/README.txt` |
| `game__assets__css__style.css` | `game/assets/css/style.css` |
| `game__assets__data__cyber_city.webp` | `game/assets/data/cyber_city.webp` |
| `game__assets__data__cyber_girl.webp` | `game/assets/data/cyber_girl.webp` |
| `game__assets__data__fountain_holo.png` | `game/assets/data/fountain_holo.png` |
| `game__assets__data__starter_anim.json` | `game/assets/data/starter_anim.json` |
| `game__assets__images__panel.webp` | `game/assets/images/panel.webp` |
| `game__assets__js__city.js` | `game/assets/js/city.js` |
| `game__assets__js__drone_src.js` | `game/assets/js/drone_src.js` |
| `game__assets__js__editor.js` | `game/assets/js/editor.js` |
| `game__assets__js__game.js` | `game/assets/js/game.js` |
| `game__assets__js__lib__get_libs.bat` | `game/assets/js/lib/get_libs.bat` |
| `game__assets__js__lib__get_libs.sh` | `game/assets/js/lib/get_libs.sh` |
| `game__assets__js__mods.js` | `game/assets/js/mods.js` |
| `game__assets__js__panel_img.js` | `game/assets/js/panel_img.js` |
| `game__assets__js__sim.js` | `game/assets/js/sim.js` |
| `game__assets__js__sky.js` | `game/assets/js/sky.js` |
| `game__assets__js__sky_light.js` | `game/assets/js/sky_light.js` |
| `game__assets__js__track.js` | `game/assets/js/track.js` |
| `game__assets__js__view.js` | `game/assets/js/view.js` |
| `game__assets__js__weapons.js` | `game/assets/js/weapons.js` |
| `game__assets__models__README.txt` | `game/assets/models/README.txt` |
| `game__assets__models__sity__layout.json` | `game/assets/models/sity/layout.json` |
| `game__assets__models__sity__list.json` | `game/assets/models/sity/list.json` |
| `game__drone.html` | `game/drone.html` |
| `game__editor.html` | `game/editor.html` |
| `game__get_libs.html` | `game/get_libs.html` |
| `game__index.html` | `game/index.html` |
| `game__view.html` | `game/view.html` |
| `index.html` | `index.html` |

## Модели `.glb` — НЕ в архиве, владелец загружает вручную

Положить в папку `game/assets/models/`:

| Файл | Обязательный? |
|---|---|
| `MotoDeva.glb` | да (синий герой) |
| `MotoDiva.glb` | да (фиолетовый герой) |
| `starter_girl.glb` | желательно (стартовая девушка) |
| `asian_themed_low_poly_night_city_buildings.glb` | если в городе есть дома |
| `palm_tree_realistic.glb` | если в городе есть пальмы |

Модели **не создавать, не генерировать, не заменять заглушками**. Если файла нет — это нормально.

## Что нельзя менять

- Содержимое файлов (особенно `game/assets/js/mods.js` ≈ 790 КБ, `sim.js`, `menu.js`) — только переносить.
- Адрес сервера онлайна — константа `SERVER` в `assets/js/menu.js`.
- Никаких ключей/токенов в репозиторий не добавлять.
