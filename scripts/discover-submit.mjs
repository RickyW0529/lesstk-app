import { language } from './discover-copy.mjs';
import { locales } from './messages.mjs';
import { categories, pricingOptions, translationLocales } from '../src/discover-validate.mjs';

// Each row follows the same locale order. Original project copy stays in English.
const languages = ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'de', 'fr', 'es'];
const labels = {
  edit: ['Update a project', '更新项目', '更新專案', 'プロジェクトを更新', '프로젝트 수정', 'Projekt aktualisieren', 'Modifier un projet', 'Actualizar proyecto'],
  intro: [
    'Draft one file in your browser. Open a public pull request on GitHub for review.',
    '在浏览器里准备一份文件，再到 GitHub 发起公开的合并请求，等待审核。',
    '在瀏覽器準備一份檔案，再到 GitHub 發起公開的合併請求，等待審核。',
    'ブラウザでファイルを 1 つ作成し、GitHub の公開プルリクエストでレビューを依頼します。',
    '브라우저에서 파일 하나를 작성하고 GitHub에서 공개 풀 리퀘스트로 검토를 요청하세요.',
    'Erstelle eine Datei im Browser und reiche sie auf GitHub als öffentlichen Pull Request zur Prüfung ein.',
    'Préparez un fichier dans le navigateur. Proposez-le à la relecture sur GitHub via une pull request publique.',
    'Prepara un archivo en el navegador y envía una solicitud de cambios pública en GitHub para su revisión.'
  ],
  closed: [
    'Public submissions are not open yet. You can prepare and download a draft here.',
    '暂未开放公开投稿。你可以先在这里生成并下载草稿。','暫未開放公開投稿。你可以先在這裡產生並下載草稿。',
    '現在、一般投稿の受付前です。ここで下書きを作成してダウンロードできます。',
    '아직 공개 접수를 시작하지 않았습니다. 초안은 작성하고 다운로드할 수 있습니다.',
    'Öffentliche Einreichungen sind noch nicht möglich. Du kannst hier einen Entwurf erstellen und herunterladen.',
    'Les contributions publiques ne sont pas encore ouvertes. Vous pouvez préparer et télécharger un brouillon.',
    'Aún no se aceptan envíos públicos. Puedes preparar y descargar un borrador.'
  ],
  guide: ['Submission guide','投稿指南','投稿指南','投稿ガイド','제출 안내','Anleitung','Guide de contribution','Guía de envío'],
  prompt: ['Copy AI prompt','复制 AI 提示词','複製 AI 提示詞','AI 用プロンプトをコピー','AI 프롬프트 복사','KI-Prompt kopieren','Copier la consigne IA','Copiar instrucción para IA'],
  name: ['Project name','项目名称','專案名稱','プロジェクト名','프로젝트 이름','Projektname','Nom du projet','Nombre del proyecto'],
  slug: ['URL slug','网址标识','網址識別碼','URL スラッグ','URL 슬러그','URL-Kürzel','Identifiant URL','Identificador URL'],
  website: ['Official website','官方网站','官方網站','公式サイト','공식 웹사이트','Offizielle Website','Site officiel','Sitio oficial'],
  category: ['Category','分类','分類','カテゴリー','카테고리','Kategorie','Catégorie','Categoría'],
  pricing: ['Pricing','收费方式','收費方式','料金体系','요금제','Preismodell','Tarification','Precio'],
  optional: ['optional','可选','選填','任意','선택 사항','optional','facultatif','opcional'],
  summary: ['What does it do?', '解决什么问题？','解決什麼問題？','何ができますか？','어떤 도구인가요?','Was kann das Projekt?','À quoi sert le projet ?','¿Para qué sirve?'],
  useCase: ['When would you use it?', '举一个具体使用场景','舉一個具體使用情境','どんな時に使いますか？','언제 사용하나요?','Wann hilft es konkret?','Quand l’utiliser ?','¿Cuándo lo usarías?'],
  limitation: ['One limitation', '说明一项局限','說明一項限制','制約を 1 つ','제약 사항 한 가지','Eine Einschränkung','Une limite','Una limitación'],
  translations: ['Translations','翻译','翻譯','翻訳','번역','Übersetzungen','Traductions','Traducciones'],
  translationHelp: [
    'Start with the summary in each language. Review translations after editing the English text.',
    '每种语言至少填写简介。修改英文后，请同步检查已有翻译。','每種語言至少填寫簡介。修改英文後，請同步檢查既有翻譯。',
    '各言語の概要から入力します。英語を変更したら、翻訳も確認してください。',
    '언어마다 요약을 먼저 입력하세요. 영어 원문을 수정한 후 번역도 확인하세요.',
    'Beginne jede Sprache mit der Kurzbeschreibung. Prüfe die Übersetzungen bei Änderungen am englischen Text.',
    'Commencez par un résumé pour chaque langue. Vérifiez les traductions si vous modifiez le texte anglais.',
    'Empieza con el resumen en cada idioma. Revisa las traducciones al cambiar el texto en inglés.'
  ],
  preview: ['Preview','预览','預覽','プレビュー','미리보기','Vorschau','Aperçu','Vista previa'],
  valid: ['Ready for review','格式检查通过','格式檢查通過','形式を確認しました','형식 확인 완료','Format geprüft','Format vérifié','Formato verificado'],
  copy: ['Copy JSON','复制 JSON','複製 JSON','JSON をコピー','JSON 복사','JSON kopieren','Copier le JSON','Copiar JSON'],
  save: ['Download','下载','下載','ダウンロード','다운로드','Herunterladen','Télécharger','Descargar'],
  manual: ['Select and copy the text below.','请手动复制下方文本。','請手動複製下方文字。','以下のテキストを手動でコピーしてください。','아래 텍스트를 직접 복사하세요.','Kopiere den Text unten manuell.','Copiez le texte ci-dessous.','Copia el texto de abajo.'],
  github: ['Open GitHub editor','前往 GitHub 编辑器','前往 GitHub 編輯器','GitHub エディターを開く','GitHub 편집기 열기','GitHub-Editor öffnen','Ouvrir l’éditeur GitHub','Abrir el editor de GitHub'],
  directory: ['Browse projects on GitHub','前往 GitHub 项目目录','前往 GitHub 專案目錄','GitHub で掲載ファイルを見る','GitHub 프로젝트 목록 보기','Projekte auf GitHub ansehen','Voir les projets sur GitHub','Ver los proyectos en GitHub'],
  check: ['Check required fields','检查并定位待填项','檢查並定位待填欄位','入力内容を確認','입력 항목 확인','Eingaben prüfen','Vérifier les champs','Revisar los campos'],
  pending: [
    'Complete the required fields to open your file in the GitHub editor.',
    '补全必填项并通过检查后，就能直接打开对应文件的 GitHub 编辑器。',
    '填妥必填欄位並通過檢查後，即可在 GitHub 編輯器開啟對應檔案。',
    '必須項目を入力してチェックを通過すると、GitHub で対象ファイルを編集できます。',
    '필수 항목을 작성하고 검사를 통과하면 GitHub 편집기에서 해당 파일을 열 수 있습니다.',
    'Fülle die Pflichtfelder aus, um die Datei im GitHub-Editor zu öffnen.',
    'Remplissez les champs obligatoires pour ouvrir le fichier dans l’éditeur GitHub.',
    'Completa los campos obligatorios para abrir el archivo en el editor de GitHub.'
  ],
  steps: [
    'Copy the JSON. Paste it in the GitHub editor, check the file path, commit on a new branch and open a pull request.',
    '复制 JSON，在 GitHub 编辑器中粘贴完整内容。核对路径，提交到新分支，再创建 Pull Request。',
    '複製 JSON，在 GitHub 編輯器中貼上完整內容。核對路徑，提交到新分支，再建立 Pull Request。',
    'JSON をコピーし、GitHub のエディターに貼り付けます。パスを確認し、新規ブランチにコミットしてプルリクエストを作成してください。',
    'JSON을 복사해 GitHub 편집기에 붙여넣으세요. 경로를 확인하고 새 브랜치에 커밋한 후 풀 리퀘스트를 여세요.',
    'Kopiere das JSON in den GitHub-Editor. Prüfe den Pfad, committe auf einem neuen Branch und öffne einen Pull Request.',
    'Collez le JSON dans l’éditeur GitHub. Vérifiez le chemin, validez sur une nouvelle branche et ouvrez une pull request.',
    'Pega el JSON en el editor de GitHub. Verifica la ruta, confirma los cambios en una rama nueva y abre una solicitud de cambios.'
  ],
  maintain: [
    'For updates, open the project in Discover and edit its file. To request removal, propose deleting only that file and explain your role in the pull request.',
    '更新时请从 Discover 的项目详情进入编辑页。申请撤下时，只删除该项目文件，并在合并请求中说明你与项目的关系。',
    '更新時請從 Discover 的專案詳情進入編輯頁。申請下架時，只刪除該專案檔案，並在合併請求中說明你與專案的關係。',
    '更新するには Discover のプロジェクト詳細から編集します。掲載終了は対象ファイルだけを削除し、プルリクエストにプロジェクトとの関係を記載してください。',
    '수정은 Discover 프로젝트 상세에서 시작하세요. 삭제를 요청하려면 해당 파일 하나만 삭제하고 풀 리퀘스트에 프로젝트와의 관계를 설명하세요.',
    'Für Änderungen öffne den Eintrag in Discover. Zur Entfernung lösche nur diese Datei und erkläre im Pull Request deine Rolle im Projekt.',
    'Modifiez la fiche depuis Discover. Pour la retirer, proposez la suppression de ce seul fichier et expliquez votre rôle dans la pull request.',
    'Edita el proyecto desde su ficha de Discover. Para retirarlo, propón eliminar solo ese archivo y explica tu relación con el proyecto en la solicitud.'
  ],
  loadError: [
    'Could not open this project. Return to Discover and check the project link.',
    '无法载入此项目，请返回 Discover 检查项目链接。','無法載入此專案，請回到 Discover 檢查專案連結。',
    '読み込めませんでした。Discover でプロジェクトのリンクを確認してください。',
    '프로젝트를 열 수 없습니다. Discover에서 링크를 확인하세요.',
    'Laden fehlgeschlagen. Prüfe den Projektlink in Discover.',
    'Chargement impossible. Vérifiez le lien du projet dans Discover.',
    'Error al cargar. Comprueba el enlace en Discover.'
  ],
  duplicate: ['Already listed. Edit the existing project.', '已收录，请编辑现有项目。','已收錄，請編輯現有專案。','掲載済みです。既存の項目を編集してください。','이미 등록되어 있습니다. 기존 프로젝트를 수정하세요.','Bereits gelistet. Bestehenden Eintrag bearbeiten.','Déjà référencé. Modifier la fiche existante.','Ya está incluido. Edita la ficha existente.']
};

const html = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

// Rendered for each locale, outside the source app translation pass.
export function submitBody(lang, repo, publicRepo = true) {
  const index = languages.indexOf(lang);
  if (index === -1 || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('Invalid submission configuration');
  const shared = language(lang);
  const t = key => html(labels[key]?.[index] ?? shared[key]);
  const base = lang === 'en' ? '' : '/' + lang.toLowerCase();
  const guide = publicRepo ? repo + (lang === 'zh-Hans' ? '/blob/main/docs/DISCOVER.zh-Hans.md' : '/blob/main/CONTRIBUTING.md') : 'https://lesstk.app/discover/CONTRIBUTING.md';
  const skill = publicRepo ? repo + '/blob/main/skills/lesstk-discover/SKILL.md' : 'https://lesstk.app/discover/SKILL.md';
  const config = ['edit','copied','manual','loadError'].map(key =>
    `data-${key.toLowerCase()}="${t(key)}"`).join(' ');
  const select = (key, options) => `<label>${t(key)}<select name="${key}" required><option value="">—</option>${options.map(x => `<option value="${x}">${t(x)}</option>`).join('')}</select></label>`;
  const fields = (locale = '') => Object.entries({summary:[20,160],useCase:[20,220],limitation:[12,180]}).map(([key,[min,max]]) =>
    `<label class="ds-text"><span>${t(key)} <small>${locale ? '' : min + '–'}${max}</small></span><textarea lang="${locale || 'en'}" name="${locale ? 'translations.' + locale + '.' : ''}${key}" rows="2" maxlength="${max * 2}" ${locale ? '' : 'required minlength="'+min+'"'}></textarea></label>`).join('');
  return `<main class="container ds-submit">
  <header>
    <a href="${base}/discover/" class="ds-back">← ${t('discover')}</a>
    <h1>${t('submit')}</h1>
    <p>${t(publicRepo ? 'intro' : 'closed')}</p>
    <div class="ds-links"><a href="${guide}" target="_blank" rel="noopener noreferrer">${t('guide')} ↗</a>
    <a href="${skill}" target="_blank" rel="noopener noreferrer">SKILL.md ↗</a>
    <button type="button" data-ai hidden>${t('prompt')}</button></div>
    <p role="status" data-ai-note></p>
    <textarea readonly hidden data-prompt aria-label="AI prompt" rows="5" lang="en">Use the instructions in ${skill} and the rules at ${publicRepo ? repo + "/blob/main/CONTRIBUTING.md" : guide}. Review this project's official sources. Ask me for missing facts. Prepare one lesstk Discover entry in content/discover/&lt;slug&gt;.json. Include its use case and a real limitation in English. Preserve existing translations when editing. Validate with npm run discover:check if you have the repository. Show the file diff and proposed PR text. Wait for my approval before publishing anything.</textarea>
  </header>
  ${publicRepo ? `<noscript><p>${t('guide')} · <a href="${repo}/tree/main/content/discover" rel="noopener noreferrer">GitHub ↗</a></p><p>${t('maintain')}</p></noscript>` : ''}
  <p data-failure role="alert"></p>
  <form autocomplete="off" data-repo="${publicRepo ? repo : ''}" ${config} hidden>
    <fieldset>
      <div class="ds-pair">
        <label>${t('name')}<input name="name" required maxlength="100" dir="auto"></label>
        <label>${t('slug')}<input name="slug" required maxlength="60" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="my-tool" spellcheck="false" autocapitalize="none"></label>
      </div>
      <label>${t('website')}<input name="website" type="url" required maxlength="240" placeholder="https://" spellcheck="false" autocapitalize="none"></label>
      <div class="ds-pair">${select('category',categories)}${select('pricing',pricingOptions)}</div>
      <label class="ds-check"><input type="checkbox" name="openSource">${t('open')}</label>
      <label><span>GitHub <small data-optional>${t('optional')}</small></span><input name="repository" type="url" maxlength="160" placeholder="https://github.com/owner/project" autocapitalize="none" spellcheck="false"></label>
      <h2>English</h2>
      ${fields()}
      <details data-translations>
        <summary>${t('translations')} <small>${t('optional')}</small></summary>
        <p>${t('translationHelp')}</p>
        ${translationLocales.map(id => `<details data-locale="${id}"><summary lang="${id}">${locales[id]}<span></span></summary>${fields(id)}</details>`).join('')}
      </details>
    </fieldset>
    <div class="ds-proof">
      <h2>${t('preview')}</h2>
      <article>
        <div class="ds-meta"><span data-facet></span><span data-cost></span></div>
        <h3 data-name>${t('name')}</h3>
        <p data-copy="summary" lang="en"></p>
        <dl>${['useCase','limitation'].map(key => `<div hidden><dt>${t(key)}</dt><dd data-copy="${key}" lang="en"></dd></div>`).join('')}</dl>
      </article>
      <div class="ds-file"><span data-path></span><span data-valid hidden>✓ ${t('valid')}</span></div>
      <p role="alert" data-error></p><a href="${base}/discover/" data-duplicate hidden>${t('duplicate')}</a>
      <div class="ds-actions">
        <button type="submit" class="btn">${t('copy')}</button>
        <button type="button" data-save>${t('save')} ↓</button>
      </div>
      <p role="status" data-result></p>
      <details data-json><summary>JSON</summary><textarea aria-label="JSON" readonly rows="9" spellcheck="false"></textarea></details>
      ${publicRepo ? `<div data-pending>
        <p>${t('pending')}</p>
        <button type="button" data-check>${t('check')}</button>
      </div>
      <p data-steps hidden>${t('steps')}</p>
      <a class="ds-next" href="${repo}/tree/main/content/discover" target="_blank" rel="noopener noreferrer" data-next data-editor="${t('github')} ↗">${t('directory')} ↗</a>` : ''}
      <p>${t('maintain')}</p>
    </div>
  </form>
</main>
<script type="module" src="/discover-submit.mjs"></script>`;
}
