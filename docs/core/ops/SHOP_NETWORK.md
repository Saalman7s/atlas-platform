# شبکهٔ فروشگاه تعاونی — اکسس‌پوینت آرچر، وای‌فای مشتری، و دامنهٔ فروش

## مشخصات دستگاه

| مورد | مقدار |
|---|---|
| دسترسی SSH (از شبکهٔ تعاونی) | `ssh tavonigas-archer-local` |
| دسترسی SSH (از هر جا، از راه تونل) | `ssh tavonigas-archer-remote` |
| کاربر | `root` · کلید `~/.ssh/id_ed25519` (`saeed@aatilis.ir`) |
| نام دستگاه | `archer-ap` |
| مدل | **TP-Link Archer C6 v2 (EU/RU/JP)** |
| فریمور | **OpenWrt 23.05.4** (`r24012-d8dd03c46f`, `ath79/generic`) — **نه فریمور استوک TP-Link** |
| آی‌پی مدیریت | `192.168.100.2` (ثابت، روی `br-lan`) |
| MAC | `68:ff:7b:e3:e1:d6` |
| فلش | ۱.۳ مگابایت کل، ~۹۰۰ کیلوبایت آزاد — **بند «فلش فقط ۱.۳ مگابایت است» در بخش ۵** |
| پنل وب | `http://192.168.100.2` (LuCI) — عمداً فقط روی همین آی‌پی گوش می‌دهد |
| نقش | سوئیچ/اکسس‌پوینت شفاف روی شبکهٔ اصلی + روتر جدا برای وای‌فای مهمان |

> **وای‌فای «فروشگاه» از ۱۴۰۵/۰۶/۲۸ خاموش است** — استفاده نشد. کانفیگش دست‌نخورده
> مانده و با یک دستور برمی‌گردد (بخش ۲). بقیهٔ سند وضعیت کامل سیستم را توصیف می‌کند.
>
> نقشهٔ کلی شبکه و سرور on-premise در [`ETEBAR_ONPREM.md`](./ETEBAR_ONPREM.md).

### دسترسی از بیرون شبکهٔ تعاونی

آرچر آی‌پی عمومی ندارد و هیچ پورتی رویش فوروارد نشده. تنها راه رسیدن به آن از بیرون،
پرش از روی سرور on-premise است که خودش از راه تونل WireGuard در دسترس است:

```
laptop ──WireGuard(tavonigas-srv)──> 10.0.1.1 (server, :2082) ──LAN──> 192.168.100.2 (archer)
```

alias `tavonigas-archer-remote` در `~/.ssh/config` همین کار را می‌کند
(`ProxyJump tavonigas-remote`). اگر جواب نداد، به ترتیب چک کن:

```bash
ip -brief addr show tavonigas-srv     # tonel balaast?
ping -c2 10.0.1.1                     # server az rah-e tonel?
ssh tavonigas-remote 'ping -c2 192.168.100.2'   # server be archer miresad?
```

> ⚠️ کلید مجاز روی آرچر **یکی** است: `~/.ssh/id_ed25519` لپ‌تاپ سعید. اگر آن لپ‌تاپ
> از دست برود، تنها راه ورود، ریست فیزیکی دستگاه است (بخش ۶). سرورهای تعاونی کلید
> جدای `claude_agent_ed25519` را می‌پذیرند — این دو یکی نیستند.

## ۱. نقشه

```
مودم Huawei Speed Wi-Fi HOME  192.168.100.1   اینترنت + تنها DHCP شبکهٔ داخلی
      │
      ├── سرور on-premise      192.168.100.70  bazaar :3007 · nginx :80/:443
      ├── لپ‌تاپ سعید (وای‌فای)  DHCP
      │
      └── archer-ap            192.168.100.2   ← کابل به یکی از پورت‌های زرد
             ├── پورت ۱ (آبی) → خالی
             ├── پورت ۲ → کارتخوان PAX
             ├── پورت ۳ → سیستم صندوق
             ├── پورت ۴ → کابل بالادست از مودم (گیگابیت)
             ├── پورت ۵ → اشغال
             └── وای‌فای «فروشگاه» → 192.168.90.0/24   ⏻ خاموش از ۱۴۰۵/۰۶/۲۸
```

> اشغال پورت‌ها در ۱۴۰۵/۰۶/۲۸ بررسی شد. برای دیدن وضعیت لحظه‌ای:
> `ssh tavonigas-archer-remote 'for p in 1 2 3 4 5; do swconfig dev switch0 port $p get link; done'`

دو شبکهٔ کاملاً مجزا روی یک دستگاه:

| | پورت‌های سیمی | وای‌فای «فروشگاه» |
|---|---|---|
| **وضعیت** | ✅ فعال | ⏻ **خاموش** (کانفیگ محفوظ) |
| **نقش آرچر** | سوئیچ شفاف (dumb AP) | روتر با NAT و فایروال |
| **سابنت** | `192.168.100.0/24` — همان شبکهٔ اصلی | `192.168.90.0/24` — جدا |
| **DHCP** | از مودم | از خود آرچر |
| **دسترسی** | کامل به همهٔ شبکه | **فقط `shop.divarg.ir`** — نه شبکهٔ داخلی، نه بقیهٔ اینترنت |

## ۲. تنظیمات فعلی

### سوئیچ — همهٔ پنج پورت یکی هستند

```
network.@switch_vlan[0].vlan='1'
network.@switch_vlan[0].ports='1 2 3 4 5 0t'
```

**سوکت آبی (پورت ۱) الان یک پورت LAN عادی است، نه WAN.** VLAN 2 حذف شده. کابل بالادست
را می‌شود در هر کدام از پنج سوکت زد و کار می‌کند.

### اینترفیس‌ها

| | |
|---|---|
| `lan` (`br-lan`) | static `192.168.100.2/24` · gateway و DNS: `192.168.100.1` |
| `guest` (`br-guest`) | static `192.168.90.1/24` · فقط وای‌فای، هیچ پورت سیمی رویش نیست |

### وای‌فای — ⏻ خاموش از ۱۴۰۵/۰۶/۲۸

هر دو رادیو `disabled='1'` شدند چون شبکهٔ مهمان عملاً استفاده نشد. **فقط رادیوها خاموش
شدند؛ هیچ کانفیگی پاک نشد** — SSID، اینترفیس `guest`، سرور DHCP، هر چهار قاعدهٔ فایروال
و صفحهٔ پورتال همگی سر جایشان‌اند.

| رادیو | باند | کانال | SSID | رمز |
|---|---|---|---|---|
| `radio0` | ۵ گیگاهرتز | ۳۶ (VHT80) | «فروشگاه» | ندارد (باز) |
| `radio1` | ۲.۴ گیگاهرتز | ۶ (HT20) — مودم روی کانال ۱ است، تداخل ندارند | «فروشگاه» | ندارد (باز) |

**روشن کردن دوباره:**

```bash
ssh tavonigas-archer-remote \
  'uci set wireless.radio0.disabled=0; uci set wireless.radio1.disabled=0; uci commit wireless; wifi reload'
```

**خاموش کردن:** همان دستور با `disabled=1`.

> نکته موقع خاموش بودن: `br-guest` هیچ عضوی ندارد (شبکهٔ مهمان فقط بی‌سیم بود)، پس
> اینترفیس پایین می‌آید و `ip addr show br-guest` آی‌پی نشان نمی‌دهد. این خرابی نیست —
> با روشن شدن رادیوها خودش برمی‌گردد.

### DHCP

```
dhcp.lan.ignore  = 1          ← حیاتی: روی شبکهٔ اصلی هرگز DHCP نده
dhcp.guest       = 192.168.90.50 تا .199 · lease چهار ساعته
```

> ⚠️ اگر `dhcp.lan.ignore` را برداری، دو سرور DHCP روی یک لایهٔ ۲ می‌شود و دستگاه‌های
> شبکهٔ اصلی آی‌پی متناقض می‌گیرند. این بدترین خرابی ممکن روی این شبکه است.

### فایروال — سیاست شبکهٔ مهمان: **همه‌چیز بسته، جز فهرست سفید**

zone `guest`: `input REJECT` · `forward REJECT` · **بدون هیچ forwarding سراسری**.
masquerade روی zone `lan` است. هرچه صریحاً مجاز نشده، REJECT می‌شود — **از جمله کل اینترنت**.

| قاعده | مقصد | نتیجه |
|---|---|---|
| `guest-dns-dhcp` | خود روتر، `53 67 68` | ACCEPT |
| `guest-portal-http` | خود روتر، `80` | ACCEPT — صفحهٔ ریدایرکت |
| `guest-to-server` | `192.168.100.70` روی `80 443 3007` | ACCEPT |
| `guest-to-shop` | `185.143.233.238`, `185.143.234.238` روی `80 443` | ACCEPT |
| — | **هر چیز دیگر** | **REJECT** |

مهمان نه به شبکهٔ داخلی می‌رسد، نه به بقیهٔ اینترنت، نه با ping می‌تواند چیزی کشف کند.
تنها دو مقصد باز است: سرور محلی، و لبهٔ آروان که `shop.divarg.ir` را سرو می‌کند.

> ⚠️ **شکنندگی این طرح: آن دو آی‌پی دستی نوشته شده‌اند.** اگر آروان آی‌پی لبه‌اش را
> عوض کند، فروشگاه برای مشتری‌ها باز نمی‌شود بدون اینکه هیچ خطای واضحی بدهد. اگر
> روزی صفحه بالا نیامد، **اول این را چک کن:**
>
> ```sh
> dig +short A shop.divarg.ir @8.8.8.8          # rooye laptop
> uci get firewall.@rule[-1].dest_ip            # rooye archer
> ```
>
> اگر فرق داشتند، فهرست را به‌روز کن:
> ```sh
> uci -q delete firewall.@rule[N].dest_ip
> uci add_list firewall.@rule[N].dest_ip='<IP-e jadid>'
> uci commit firewall && /etc/init.d/firewall restart
> ```
>
> راه اصولی‌تر این بود که dnsmasq هر آی‌پی resolve‌شده را خودکار در یک nftset بریزد
> (`nftset=/shop.divarg.ir/4#inet#fw4#shopset`)، ولی به `dnsmasq-full` نیاز دارد و
> **در فلش ۱.۳ مگابایتی این دستگاه جا نمی‌شود** — بخش ۵ را بخوان.

### ریدایرکت خودکار بعد از اتصال

دامنه‌هایی که گوشی‌ها برای «تشخیص اتصال به اینترنت» صدا می‌زنند در dnsmasq به
`192.168.90.1` برگردانده می‌شوند (`connectivitycheck.gstatic.com`، `captive.apple.com`،
`msftconnecttest.com`، `detectportal.firefox.com` و چند تای دیگر). یک instance جدای
`uhttpd` روی `192.168.90.1:80` صفحهٔ `/www-portal/index.html` را می‌دهد که به
`https://shop.divarg.ir/` ریدایرکت می‌کند.

**LuCI عمداً به `192.168.100.2` محدود شد** (`uhttpd.main.listen_http`) تا پنل روتر روی
شبکهٔ مهمان اصلاً دیده نشود و پورت ۸۰ آن سابنت برای پورتال آزاد باشد.

> **محدودیت شناخته‌شده:** چون بررسی اتصال همیشه ریدایرکت می‌گیرد، گوشی شبکه را
> «بدون اینترنت» می‌بیند و صفحه را در مرورگر کوچک captive باز می‌کند. آن مرورگر
> معمولاً **به دوربین دسترسی نمی‌دهد**. برای اسکن بارکد باید صفحه را در مرورگر اصلی
> باز کرد. اگر این رفتار آزاردهنده شد، خاموش کردنش یک دستور است:
> ```sh
> uci -q delete dhcp.@dnsmasq[0].address && uci commit dhcp && /etc/init.d/dnsmasq restart
> ```

## ۳. دامنهٔ فروش

| | |
|---|---|
| دامنه | `shop.divarg.ir` |
| DNS عمومی | آروان‌کلود (`185.143.233.238`, `185.143.234.238`) |
| vhost | `/www/server/panel/vhost/nginx/shop.divarg.ir.conf` — **دستی ساخته شده، در UI اَی‌اَی‌پنل نیست** |
| گواهی | self-signed ده‌ساله در `/www/server/panel/vhost/cert/shop.divarg.ir/` (انقضا ۲۰۳۶) |
| مقصد پروکسی | `127.0.0.1:3007` → کانتینر `atlas-bazaar-prod` |

**چرا گواهی خودامضا کافی است:** مرورگر مشتری به آروان وصل می‌شود و گواهی معتبر
Let's Encrypt خودِ آروان را می‌بیند. گواهی خودامضا فقط برای لینک آروان↔سرور است.

**چرا مسیر از آروان رد می‌شود و hairpin نیست:** مهمان به آی‌پی آروان (بیرونی) وصل
می‌شود؛ آروان جداگانه به آی‌پی عمومی سرور وصل می‌شود. این دو اتصال مستقل‌اند، پس
محدودیت NAT hairpin مودم (بند مربوطه در `ETEBAR_ONPREM.md`) اینجا پیش نمی‌آید.

### 🔴 تصمیم باز — `NEXTAUTH_URL`

الان `NEXTAUTH_URL=http://192.168.100.70:3007` است. `next-auth` نسخهٔ ۴ تک‌مقداری است:
بعد از ورود، کاربر را به همان مبدأ می‌فرستد. یعنی **ورود از راه دامنه کاربر را به
آی‌پی پرت می‌کند** و HTTPS (و در نتیجه دوربین) از دست می‌رود.

عوض کردنش به `https://shop.divarg.ir` مشکل دامنه را حل می‌کند ولی **سیستم صندوق سیمی
را وابسته به اینترنت می‌کند** — اگر اینترنت قطع شود، ورود به صندوق هم می‌شکند.

راه سوم (توصیه‌شده ولی هزینه‌دار): گواهی واقعی Let's Encrypt برای `shop.divarg.ir`
روی خود سرور + رزولوشن محلی دامنه به `192.168.100.70`. آن‌وقت همه — صندوق، اپراتور،
مشتری — از یک آدرس استفاده می‌کنند، بدون وابستگی به اینترنت و بدون هشدار گواهی.
نیاز به توکن API آروان برای چالش DNS-01 دارد.

**تا وقتی این تصمیم گرفته نشده، `NEXTAUTH_URL` دست نخورده باقی مانده و صندوق سالم کار می‌کند.**

## ۴. برگرداندن سوکت آبی به WAN — بدون خراب کردن چیزی

اگر روزی خواستی آرچر دوباره روتر مستقل شود و کابل اینترنت مستقیم در سوکت آبی برود،
**فقط برگرداندن VLAN کافی نیست.** این پنج چیز با هم عوض می‌شوند:

### چه چیزی می‌شکند اگر فقط VLAN را برگردانی

| اگر این را عوض کنی | این می‌شکند |
|---|---|
| VLAN 2 را برگردانی ولی `network.wan` نسازی | پورت آبی مرده می‌ماند — نه LAN است نه WAN |
| `wan` بسازی ولی `lan` را روی `192.168.100.2` بگذاری | آرچر دو مسیر به یک شبکه پیدا می‌کند؛ routing نامعین می‌شود |
| روتر شود ولی `dhcp.lan.ignore=1` بماند | هیچ دستگاه سیمی آی‌پی نمی‌گیرد |
| روتر شود ولی zone `guest` هنوز به `lan` forward کند | ترافیک مهمان به‌جای WAN از LAN بیرون می‌رود |
| سیستم صندوق پشت NAT جدید بیفتد | سرور `192.168.100.70` دیگر به آن نمی‌رسد — همان دلیلی که اول کار AP شد |

### دستور کامل بازگشت به روتر

```sh
# 1) VLAN-ha: port 1 dobare WAN
uci set network.@switch_vlan[0].ports='2 3 4 5 0t'
uci add network switch_vlan
uci set network.@switch_vlan[-1].device='switch0'
uci set network.@switch_vlan[-1].vlan='2'
uci set network.@switch_vlan[-1].ports='1 0t'

# 2) interface-e wan
uci set network.wan=interface
uci set network.wan.device='eth0.2'
uci set network.wan.proto='dhcp'

# 3) lan bargardad be sabk-e router-e mostaghel
uci set network.lan.ipaddr='192.168.10.1'
uci -q delete network.lan.gateway
uci -q delete network.lan.dns

# 4) DHCP rooye lan roshan
uci -q delete dhcp.lan.ignore

# 5) firewall: zone-e wan besaz va guest ra be wan bebar
uci add firewall zone
uci set firewall.@zone[-1].name='wan'
uci set firewall.@zone[-1].network='wan'
uci set firewall.@zone[-1].input='REJECT'
uci set firewall.@zone[-1].output='ACCEPT'
uci set firewall.@zone[-1].forward='REJECT'
uci set firewall.@zone[-1].masq='1'
# masq az lan bardashte shavad
uci -q delete firewall.@zone[0].masq

uci commit
/etc/init.d/network restart
```

بعدش قواعد `guest-to-server` و `guest-block-*` را بازبینی کن — آدرس `192.168.100.70`
دیگر معنی ندارد اگر سرور پشت WAN بماند.

> ⚠️ **این تغییر را از راه SSH روی وای‌فای نزن.** مسیر مدیریتی الان `192.168.100.2`
> روی `br-lan` است و در گام ۳ عوض می‌شود؛ وسط کار دسترسی قطع می‌شود. یا با کابل به یکی
> از پورت‌های LAN وصل شو، یا الگوی «اسکریپت + تایمر بازگشت» را به کار ببر (نمونه در
> بخش ۶).

## ۵. عیب‌یابی

| نشانه | جای اول برای نگاه کردن |
|---|---|
| مهمان‌ها آی‌پی نمی‌گیرند | `netstat -lnup \| grep :67` — dnsmasq گاهی زودتر از اینترفیس بالا می‌آید. `/etc/init.d/dnsmasq restart` |
| صفحهٔ فروشگاه برای مشتری باز نمی‌شود | **اول از همه:** آی‌پی‌های آروان عوض شده‌اند؟ `dig +short A shop.divarg.ir` را با `uci get firewall.@rule[-1].dest_ip` مقایسه کن (بخش ۲) |
| مطمئن شوی قاعده کار می‌کند | `nft list chain inet fw4 forward_guest` — شمارندهٔ `guest-to-shop` باید بالا برود |
| مهمان به شبکهٔ داخلی دسترسی دارد | یک `config forwarding` سراسری برگشته. `uci show firewall \| grep forwarding` باید **خالی** باشد |
| گوشی می‌گوید «اینترنت ندارد» | درست است و عمدی. فقط `shop.divarg.ir` باز است؛ گوشی برای بقیهٔ کارها به دیتای موبایل می‌رود |
| ریدایرکت خودکار نمی‌آید | گوشی DNS خودش را استفاده می‌کند (DNS-over-HTTPS). قابل حل نیست، طبیعی است |
| دستگاه‌های سیمی آی‌پی عجیب می‌گیرند | `uci get dhcp.lan.ignore` باید `1` باشد |
| به LuCI نمی‌رسم | فقط از `192.168.100.2` جواب می‌دهد، از شبکهٔ مهمان عمداً نه |

### 🔴 فلش فقط ۱.۳ مگابایت است — قبل از هر `opkg install` بخوان

`/overlay` روی این دستگاه **۱.۳ مگابایت** است و حدود **۹۰۰ کیلوبایت** آزاد دارد.
یک بار نصب `dnsmasq-full` (به‌خاطر وابستگی‌های DNSSEC: `libgmp` ۴۵۰ک + `libnettle` ۳۲۲ک
+ `libhogweed` ۳۲۲ک) فلش را پر کرد و نتیجه‌اش این شد:

- opkg نتوانست فایل status را بنویسد ➜ نصب نیمه‌کاره و **ثبت‌نشده**
- باینری `dnsmasq` ناقص نوشته شد ➜ `Permission denied` موقع اجرا
- `dnsmasq` قبلی حذف شده بود ➜ **DHCP شبکهٔ مهمان از کار افتاد**
- `/etc/config/dhcp` با نسخهٔ پیش‌فرض بسته جایگزین شد ➜ کانفیگ مهمان رفت
- DNS خودِ روتر هم شکست (چون `resolv.conf` به `127.0.0.1` یعنی همان dnsmasq اشاره می‌کرد)
  ➜ `opkg` دیگر حتی نمی‌توانست چیزی دانلود کند

**پورت‌های سیمی — صندوق و کارتخوان — در تمام این مدت سالم ماندند**، چون آی‌پی‌شان را
از مودم می‌گیرند و ترافیک‌شان صرفاً bridge می‌شود؛ به dnsmasq آرچر ربطی ندارند. این
دقیقاً همان چیزی است که طراحی dumb AP تضمین می‌کند.

**قاعده برای دفعهٔ بعد:**

```sh
df -h /overlay                       # aval faza ra bebin
cp /etc/config/dhcp /root/dhcp.bak   # config ra jodagane backup begir
opkg install --noaction <package>    # hajm-e vaghei ra bebin, ba'd nasb kon
```

اگر DNS روتر شکست، موقتاً: `rm /etc/resolv.conf && echo "nameserver 192.168.100.1" > /etc/resolv.conf`
و بعد از نصب، symlink را برگردان: `ln -sf /tmp/resolv.conf /etc/resolv.conf`

### دیدن ترافیک یک پورت سیمی

`tcpdump` **نصب نیست** — برای آزاد کردن فلش برداشته شد. سوئیچ port mirroring دارد،
پس اگر لازم شد:

```sh
opkg update && opkg install tcpdump-mini    # ~585K ba libpcap
swconfig dev switch0 set mirror_source_port 2    # 2 = kartkhan
swconfig dev switch0 set mirror_monitor_port 0   # 0 = CPU
swconfig dev switch0 set enable_mirror_rx 1
swconfig dev switch0 set enable_mirror_tx 1
swconfig dev switch0 set apply
tcpdump -i eth0 -nn -e
# ba'd az kar hatman khamoosh kon va tcpdump ra bardar:
swconfig dev switch0 set enable_mirror_rx 0
swconfig dev switch0 set enable_mirror_tx 0
swconfig dev switch0 set apply
opkg remove tcpdump-mini libpcap1
```

## ۶. بک‌آپ و الگوی تغییر امن

روی خود دستگاه:

| مسیر | چیست |
|---|---|
| `/root/config-backup-preAP` | کانفیگ قبل از تبدیل به اکسس‌پوینت |
| `/root/config-preGuest` | کانفیگ قبل از ساخت شبکهٔ مهمان |
| `/root/network.pre-switch` | `network` قبل از ادغام VLANها |

**الگوی تغییر امن روی دستگاهی که از راه دور مدیریت می‌شود** — هر تغییر شبکه‌ای که
می‌تواند دسترسی را قطع کند با این الگو انجام شد و دو بار جان داد:

```sh
# rollback.sh — agar ta 300 sanie ta'eed nagirad, bargardan va reboot
cat > /root/rollback.sh <<'EOF'
#!/bin/sh
sleep 300
[ -f /tmp/ok ] && exit 0
cp -a /root/config-preGuest/. /etc/config/
sync; reboot
EOF
chmod +x /root/rollback.sh
( /root/rollback.sh & )     # ← `setsid` rooye in build vojood NADARAD
# ... taghirat ...
# ba'd az ta'eed-e dastresi:  touch /tmp/ok
```

> `setsid` روی این بیلد OpenWrt نصب نیست. `( cmd & )` کار می‌کند،
> `setsid cmd &` بی‌صدا شکست می‌خورد و اسکریپت هرگز اجرا نمی‌شود.

### گرفتن بک‌آپ کامل روی لپ‌تاپ

بک‌آپ‌های `/root/` روی خودِ فلش دستگاه‌اند — اگر فلش بمیرد با آن‌ها می‌روند. نسخهٔ
بیرونی بگیر:

```bash
ssh tavonigas-archer-remote 'sysupgrade -b -' > archer-ap-$(date +%Y%m%d).tar.gz
```

خروجی حدود ۷ کیلوبایت است و **همهٔ کانفیگ** (۳۱ فایل: کل `/etc/config`، کلیدهای
dropbear، `/www-portal`) را دارد.

**چون کلید SSH دستگاه داخلش است، در گیت نمی‌رود.** آخرین نسخه:

```
~/داده/تعاونی-گاز/آرچر/archer-ap-14050628.tar.gz    (۱۴۰۵/۰۶/۲۸)
```

همان‌جا یک `README.md` کوتاه هست که دستور گرفتن و بازگرداندن را تکرار می‌کند، تا اگر
کسی فقط آن پوشه را دید هم بداند با آن چه کند.

بازگرداندنش روی دستگاهِ ریست‌شده:

```bash
cat archer-ap-YYYYMMDD.tar.gz | ssh root@192.168.1.1 'sysupgrade -r -'
```

### 🔴 بازیابی وقتی دسترسی از دست رفت

کلید مجاز روی آرچر **فقط یکی** است (`~/.ssh/id_ed25519` لپ‌تاپ سعید). اگر آن کلید یا
دسترسی شبکه از دست برود، راه نرم‌افزاری وجود ندارد — باید فیزیکی سراغ دستگاه رفت.

| وضعیت | کار |
|---|---|
| SSH جواب نمی‌دهد ولی دستگاه بالاست | با کابل مستقیم به یکی از پورت‌های زرد، LuCI روی `http://192.168.100.2` |
| کانفیگ شبکه خراب شده، اصلاً بالا نمی‌آید | **failsafe**: دستگاه را روشن کن، وقتی LED شروع به چشمک زدن کرد دکمهٔ Reset را بزن. دستگاه روی `192.168.1.1` بالا می‌آید بدون رمز: `telnet 192.168.1.1` یا `ssh root@192.168.1.1`. از آنجا `firstboot` یا اصلاح دستی |
| هیچ‌کدام جواب نداد | ریست کارخانه: Reset را ۱۰ ثانیه نگه دار. **OpenWrt برمی‌گردد به پیش‌فرض `192.168.1.1`، نه فریمور TP-Link** |

> ⚠️ بعد از ریست کارخانه، **همهٔ کانفیگ این سند از بین می‌رود** — آی‌پی ثابت، ادغام
> VLAN، شبکهٔ مهمان، فایروال، پورتال. یا از بک‌آپ `sysupgrade -r` برگردان، یا بخش‌های
> ۲ و ۴ را از نو اجرا کن. **در آن حالت DHCP دستگاه روشن است و اگر به شبکهٔ اصلی وصلش
> کنی، دو سرور DHCP روی یک لایهٔ ۲ می‌شود** — اول `dhcp.lan.ignore=1` را بگذار، بعد
> کابل را بزن.

## ۷. کارهای باز

- [ ] تصمیم `NEXTAUTH_URL` (بخش ۳) — تا آن موقع دامنه برای ورود کامل نیست
- [ ] گواهی واقعی Let's Encrypt برای `shop.divarg.ir` اگر مسیر محلی انتخاب شد
- [ ] آی‌پی ثابت کارتخوان — `CshEIpType` ➜ `STATIC` روی خود دستگاه، یا رزرو روی مودم
      با مک `00:17:6F:73:17:82`. جزئیات در [`../../bazaar/NOTES.md`](../../bazaar/NOTES.md) بند ۱
- [ ] بک‌آپ بیرونی ۱۴۰۵/۰۶/۲۸ در `~/داده/تعاونی-گاز/آرچر/` گرفته شد، ولی **فقط روی
      لپ‌تاپ است** — هنوز روی هارد اکسترنال آینه نشده. دفعهٔ بعد که هارد وصل شد،
      کپی‌اش کن
- [ ] **تنها یک کلید SSH مجاز است.** اگر لپ‌تاپ سعید از دست برود، ورود فقط با ریست
      فیزیکی ممکن است (بخش ۶). اگر کلید دومی لازم شد:
      `ssh tavonigas-archer-remote 'cat >> /etc/dropbear/authorized_keys' < کلید.pub`
- [ ] **پورت ۳ روی ۱۰ مگابیت سنک شده** (۱۴۰۵/۰۶/۲۸) درحالی‌که قبلاً ۱۰۰ بود. افت
      ۱۰۰ ➜ ۱۰ معمولاً یعنی یکی از جفت‌سیم‌های کابل قطع شده یا سوکت شل است، نه خرابی
      دستگاه. اگر سیستم صندوق کند شد، اول کابلش را عوض کن
