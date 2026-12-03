# Castlist Studio

インスタンス割と背景画像からキャスト表のPNGを作成する、ブラウザ上の画像エディターです。[キャスト表エディターを開く](https://hinaclvf.github.io/castlist-studio/)

## 使い方

1. 「キャスト名」にインスタンス割を貼り付けます。4列の表を貼ると第1〜第4に振り分けます。各インスタンスを選んで1行ずつ入力することもできます。
2. 背景は墨流しの汎用テンプレート、デルソティークの原作背景、手元の画像から選べます。汎用テンプレートにはインスタンス番号が入ります。
3. 「画像の向き」で横長（1920 × 1080 px）または縦長（1080 × 1920 px）を選べます。手元の画像では「元の比率」も選べます。
4. 「文字と下線」で全インスタンス共通の配置・サイズ・色を調整します。3色の下線は各色・距離・太さ・ぼかしを変更できます。
5. 「PNGを保存」で表示中の画像を保存します。「一括保存」では入力済みのインスタンスのPNGを1つのZIPとして保存します。

名簿・画像の処理は端末内で完結します。スタイル設定はブラウザに保存し、名簿と選択画像はページを開いている間だけ保持します。持ち込み画像は、指定した向きに合わせて全体が収まるように配置します。「元の比率」では原寸を基本とし、長辺が4096 pxを超える場合は比率を維持して縮小します。

## 公開・更新

GitHub Pages は `main` ブランチのルートを公開します。HTML・CSS・JavaScriptと同梱の画像・フォントのみで動作し、ビルドは不要です。

## 原作と素材

Lain96（レイン）さんの許諾を得て、DST-CASTLIST-GENをフォークしました。デルソティークの背景画像と描画・名簿処理の元になった実装は原作を引き継いでいます。[Lain96/castgen](https://github.com/Lain96/castgen)

汎用テンプレート「墨流し」の背景は ImageGen で作成し、見出しとインスタンス番号をブラウザで重ねています。

<details><summary>墨流しの背景と制作プロンプト</summary>

[背景画像](assets/suminagashi.png)

Create a landscape 16:9 blank background plate for a reusable Japanese event roster. Full-bleed front-facing 2D fine-art stationery scan. The middle 72 percent is a calm luminous unmarked ivory paper field, almost white. Confine a beautiful pair of asymmetrical, delicate flowing Japanese suminagashi marbled ink currents to the extreme top left and diagonally opposite bottom right corner. A graceful rhythm of fine sage, jade, pale warm gray and a few fine muted aged-gold hairlines, softly irregular hand-inked parallel contour lines on warm handmade paper. The marbling hugs the border and tapers elegantly, wider in just the two corners. Quiet contemporary premium editorial print design, with plenty of breathable negative space for a roster over the middle. No typography, letters, text, boxes, logos, ribbons, symbols, people, botanical motifs, cast shadows, mockup, or outer margins. The design must also work turned 90 degrees.

</details>

名前の描画には Noto Serif JP を使用します。フォントは Fontsource の `@fontsource-variable/noto-serif-jp` 5.3.1 から同梱しています。[フォントライセンス](assets/noto-serif-jp/LICENSE)
