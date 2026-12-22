import { locales } from './messages.mjs';

const copy = {
  discover: ['Discover','工具精选','工具精選','ツールを探す','도구 둘러보기','Descubrir','Découvrir','Entdecken'],
  lead: [
    'Independent tools and open source projects. See where each one helps and what to watch for.',
    '来自独立开发者和开源社区的工具。每款都写清适用场景和使用限制。',
    '來自獨立開發者與開源社群的工具。每款都說明適用情境與使用限制。',
    '個人開発者やオープンソースのツールを、活用例と注意点から探せます。',
    '독립 개발자와 오픈 소스 커뮤니티의 도구를 활용 사례와 주의점으로 살펴보세요.',
    'Herramientas independientes y proyectos de código abierto, con ejemplos de uso y limitaciones.',
    'Des outils indépendants et des projets open source, avec des exemples concrets et leurs limites.',
    'Unabhängige Tools und Open-Source-Projekte mit konkreten Beispielen und ihren Grenzen.'
  ],
  submit: ['Submit a project','提交项目','提交專案','プロジェクトを投稿','프로젝트 등록','Proponer un proyecto','Proposer un projet','Projekt einreichen'],
  how: ['Submit or update one listing through a GitHub pull request.','通过 GitHub 合并请求提交或更新一个项目。','透過 GitHub 合併請求提交或更新一個專案。','GitHub のプルリクエストで掲載や更新を申請できます。','GitHub 풀 리퀘스트로 프로젝트를 등록하거나 수정하세요.','Envía o actualiza una ficha con una pull request en GitHub.','Ajoutez ou modifiez une fiche via une pull request sur GitHub.','Eintrag über einen Pull Request auf GitHub vorschlagen oder ändern.'],
  all: ['All tools','全部工具','全部工具','すべて','전체','Todas','Tous','Alle'],
  developer: ['Development','开发','開發','開発','개발','Desarrollo','Développement','Entwicklung'],
  server: ['Servers','服务器','伺服器','サーバー','서버','Servidores','Serveurs','Server'],
  ai: ['Local AI','本地 AI','本機 AI','ローカル AI','로컬 AI','IA local','IA locale','Lokale KI'],
  photo: ['Photography','摄影','攝影','写真','사진','Fotografía','Photo','Fotografie'],
  media: ['Audio & video','音视频','影音','音声・動画','오디오와 비디오','Audio y vídeo','Audio et vidéo','Audio und Video'],
  productivity: ['Productivity','效率','生產力','仕事効率化','생산성','Productividad','Productivité','Produktivität'],
  search: ['Search by name or task','搜索名称或用途','搜尋名稱或用途','名前や用途で検索','이름 또는 용도 검색','Buscar por nombre o uso','Rechercher par nom ou usage','Nach Name oder Aufgabe suchen'],
  clear: ['Clear filters','清除筛选','清除篩選','条件をクリア','필터 지우기','Quitar filtros','Effacer les filtres','Filter löschen'],
  empty: ['No matching tools','没有匹配的工具','沒有符合的工具','該当するツールはありません','일치하는 도구가 없습니다','Sin resultados','Aucun résultat','Keine Treffer'],
  open: ['Open source','开源','開源','オープンソース','오픈 소스','Código abierto','Open source','Open Source'],
  free: ['Free','免费','免費','無料','무료','Gratis','Gratuit','Kostenlos'],
  paid: ['Paid','付费','付費','有料','유료','De pago','Payant','Kostenpflichtig'],
  freemium: ['Free plan','有免费版','提供免費版','無料プランあり','무료 요금제','Plan gratuito','Offre gratuite','Gratis-Tarif'],
  pricing: ['All prices','所有价格','所有價格','すべての料金','모든 요금','Todos los precios','Tous les tarifs','Alle Preise'],
  site: ['Visit website','访问官网','前往官網','公式サイト','공식 웹사이트','Sitio oficial','Site officiel','Zur Website'],
  use: ['When to use it','适用场景','適用情境','活用例','활용 사례','Cuándo usarlo','Quand l’utiliser','Anwendungsbeispiel'],
  limit: ['Keep in mind','使用限制','使用限制','注意点','주의 사항','Ten en cuenta','À savoir','Zu beachten'],
  more: ['More in this category','同类工具','同類工具','同じカテゴリのツール','같은 분류의 도구','En la misma categoría','Dans la même catégorie','Ähnliche Tools'],
  related: ['From lesstk','lesstk 自研应用','lesstk 自家應用程式','lesstk のアプリ','lesstk 앱','De lesstk','Par lesstk','Von lesstk'],
  external: ['Third-party project','第三方项目','第三方專案','外部プロジェクト','외부 프로젝트','Proyecto externo','Projet tiers','Externes Projekt'],
  edit: ['Suggest an edit','建议修改','建議修改','修正を提案','수정 제안','Proponer cambios','Proposer une correction','Änderung vorschlagen'],
  badge: ['Embed this badge','嵌入收录徽章','嵌入收錄徽章','バッジを埋め込む','배지 삽입','Insertar insignia','Intégrer ce badge','Badge einbetten'],
  copy: ['Copy Markdown','复制 Markdown','複製 Markdown','Markdown をコピー','Markdown 복사','Copiar Markdown','Copier le Markdown','Markdown kopieren'],
  copied: ['Copied','已复制','已複製','コピーしました','복사됨','Copiado','Copié','Kopiert'],
  visit: ['Browse all tools','浏览全部工具','瀏覽全部工具','すべて見る','모든 도구 보기','Ver todas','Voir tous les outils','Alle Tools ansehen'],
  picks: ['Beyond lesstk','也值得一试','也值得一試','おすすめの外部ツール','추천 외부 도구','Más allá de lesstk','Ailleurs que chez lesstk','Weitere Empfehlungen'],
  projects: ['Projects','个项目','個專案','件','개 프로젝트','Proyectos','Projets','Projekte']
};

export function language(id) {
  const index = Object.keys(locales).indexOf(id);
  return Object.fromEntries(Object.entries(copy).map(([key,row]) => {
    if (!row[index]) throw new Error('Missing Discover string ' + key + ' in ' + id);
    return [key, row[index]];
  }));
}
