# Boyaxana — onlayn boya mağazası (boyaxana.az)

Polistar boyalarının onlayn satışı: kataloq (39 məhsul), rəng və həcm seçimi, tonlama kodu, səbət, sifariş forması, boya kalkulyatoru. Sifarişlər Telegram-a gəlir.

## Necə işləyir
| Hissə | Harada | Nə edir |
|---|---|---|
| `site/` | Cloudflare Worker **icy-heart-cf4e** (statik fayllar) | Saytın özü |
| `order-worker/worker.js` | Cloudflare Worker **boyana-order** | Sifarişi qəbul edib Telegram-a göndərir |
| `hostinq-php/` | — | Adi PHP hostinq üçün alternativ (hazırda istifadə olunmur) |

## Dəyişiklik etmək
- **Telefon, WhatsApp, e-poçt, çatdırılma qiymətləri:** `site/config.js`
- **Məhsullar və qiymətlər:** `site/index.html` → `const P=[...]`
- **Şəkillər:** `site/img/`

Dəyişiklikdən sonra Cloudflare → icy-heart-cf4e → **New deployment** → `site/` qovluğunun içindəkiləri yükləyin.

## Gizli məlumatlar
Telegram tokeni repoda **yoxdur**. O, Cloudflare → boyana-order → Settings → Variables and Secrets bölməsində saxlanılır (`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`).
