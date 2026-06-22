import { ChangeEvent, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'thumbnail-case-analyzer-state';
const PROJECTS_STORAGE_KEY = 'thumbnailSupportProjects';
const CURRENT_PROJECT_ID_STORAGE_KEY = 'thumbnailSupportCurrentProjectId';
const CURRENT_PROJECT_NAME_STORAGE_KEY = 'thumbnailSupportCurrentProjectName';
const DEVELOPER_MEMO_STORAGE_KEY = 'thumbnailSupportDeveloperMemo';
const CHATGPT_WORK_URL_STORAGE_KEY = 'thumbnailSupportChatGptWorkUrl';
const BACKUP_STORAGE_KEYS = [
  STORAGE_KEY,
  PROJECTS_STORAGE_KEY,
  CURRENT_PROJECT_ID_STORAGE_KEY,
  CURRENT_PROJECT_NAME_STORAGE_KEY,
  DEVELOPER_MEMO_STORAGE_KEY,
  CHATGPT_WORK_URL_STORAGE_KEY,
];
const DEFAULT_N8N_WEBHOOK_URL = 'https://road-to-50.xvps.jp/webhook/thumbnail-search';
const DEFAULT_N8N_VIDEO_DETAIL_WEBHOOK_URL = 'https://road-to-50.xvps.jp/webhook/video-detail';

const DEFAULT_DEVELOPER_MEMO = `今後の改善メモ：

・ステップ0の案件チェック結果から、ステップ1へ転記しやすくする
・案件チェック結果を貼り付けたあと、動画テーマ・主訴求・副訴求・ターゲットなどを抽出できるようにする
・参考チャンネル再現型の案件に対応する
・参考チャンネルがある場合、伸びている動画を仮の制作対象として扱えるようにする
・参考チャンネルのサムネ傾向分析プロンプトを追加する
・案件タイプ判定を追加する
  - 具体動画制作型
  - 参考チャンネル再現型
  - 継続クリエイター募集型
  - 情報不足型
  - バナー/商品画像型
・連動反映は、保存機能が安定してから実装する`;

type AdoptionStatus = 'あり' | '保留' | 'なし';
type ProductionMode =
  | '未設定'
  | '本番動画制作モード'
  | '応募用サンプル制作モード'
  | '参考チャンネル再現型モード';

type CaseInfo = {
  productionMode: ProductionMode;
  modeDecisionReason: string;
  caseName: string;
  videoTheme: string;
  scenario: string;
  titleIdeas: string;
  thumbnailText: string;
  target: string;
  clientIntent: string;
  referenceVideoUrl: string;
  referenceChannelUrl: string;
  avoidExpressions: string;
  deliveryMemo: string;
};

type CaseMemo = {
  transcriptVideoUrl: string;
  youtubeTranscript: string;
  appealAnalysisResult: string;
  referenceThumbnailAnalysisResult: string;
  assumedTarget: string;
  targetPain: string;
  targetDesire: string;
  videoPromise: string;
  mainAppeal: string;
  subAppeal: string;
  avoidAppeal: string;
  sampleVideoUrl: string;
  sampleVideoTitle: string;
  sampleReferenceChannelUrl: string;
  sampleVideoSelectionReason: string;
  sampleThumbnailFeatures: string;
  generatedImageCheckResult: string;
  photoshopElementBreakdownResult: string;
};

type CompetitorThumbnail = {
  id: string;
  quickJudge: QuickJudge;
  quickMemo: string;
  searchWord: string;
  searchRank: string;
  researchDate: string;
  videoTitle: string;
  videoUrl: string;
  videoId: string;
  channelName: string;
  subscribers: string;
  publishedAt: string;
  viewCount: string;
  likeCount: string;
  commentCount: string;
  duration: string;
  durationSec: string;
  highQualityThumbnailUrl: string;
  localSavePath: string;
  thumbnailText: string;
  thumbnailType: ThumbnailType;
  thumbnailTypeDetail: string;
  mainAppeal: string;
  subAppeal: string;
  textColorDecoration: string;
  clickReason: string;
  suspiciousElements: string;
  nonSuspiciousElements: string;
  imitateGoodPoints: string;
  imitateBadPoints: string;
  appealCompatibility: string;
  memo: string;
  analysisResult: string;
  objectiveScore: number;
  intuition: number;
  caseFit: number;
  practiceValue: number;
  lowAiLook: number;
  patternStrength: number;
  adoptionStatus: AdoptionStatus;
  thumbnailUrlError: string;
};

type SearchPriority = 'A' | 'B' | 'C';
type QuickJudge = 'A' | 'B' | 'C' | '';
type ThumbnailCandidateStatus = '確認中' | '存在あり' | '存在なし' | '未確認';

type SearchWordMemo = {
  id: string;
  word: string;
  priority: SearchPriority;
  researchCount: string;
  thumbnailAppeal: string;
  memo: string;
  checked: boolean;
};

type ExtractedSearchWord = {
  category: string;
  rank: string;
  word: string;
  intent: string;
  thumbnailAppeal: string;
  priority: SearchPriority;
};

type N8nSettings = {
  webhookUrl: string;
  videoDetailWebhookUrl: string;
};

type N8nYouTubeCandidate = {
  topic: string;
  query: string;
  searchedAt: string;
  quickJudge?: QuickJudge;
  quickMemo?: string;
  searchRank?: number | string;
  searchSource?: string;
  videoId: string;
  videoUrl: string;
  title: string;
  channelTitle: string;
  channelId: string;
  publishedAt: string;
  viewCount: number;
  likeCount?: number;
  commentCount?: number;
  subscriberCount?: number | null;
  hiddenSubscriberCount?: boolean;
  channelViewCount?: number | null;
  channelVideoCount?: number | null;
  viewSubscriberRatio?: number | null;
  duration?: string;
  durationSec?: number;
  thumbnail: string;
};

type NumberedN8nCandidate = {
  candidate: N8nYouTubeCandidate;
  displayNumber: number;
};

type NormalizedN8nVideoDetail = {
  topic?: string;
  query?: string;
  searchedAt?: string;
  videoId: string;
  videoUrl: string;
  title?: string;
  channelTitle?: string;
  channelId?: string;
  publishedAt?: string;
  viewCount?: number | string;
  likeCount?: number | string;
  commentCount?: number | string;
  subscriberCount?: number | string | null;
  hiddenSubscriberCount?: boolean;
  channelViewCount?: number | string | null;
  channelVideoCount?: number | string | null;
  viewSubscriberRatio?: number | string | null;
  duration?: string;
  durationSec?: number | string;
  thumbnail: string;
  missingFields: string[];
};

type AppState = {
  jobPostingText: string;
  jobCheckResultText: string;
  caseInfo: CaseInfo;
  caseMemo: CaseMemo;
  searchWordMemos: SearchWordMemo[];
  n8nSettings: N8nSettings;
  competitors: CompetitorThumbnail[];
};

type SavedProject = {
  id: string;
  name: string;
  savedAt: string;
  data: AppState;
};

type ThumbnailType =
  | '月収達成型'
  | '失敗回避型'
  | 'ロードマップ型'
  | '比較型'
  | '実体験型'
  | '初心者安心型'
  | '現実暴露型'
  | '権威型'
  | 'チェックリスト型'
  | 'その他';

type FieldConfig<T> = {
  key: keyof T;
  label: string;
  multiline?: boolean;
};

const thumbnailTypes: ThumbnailType[] = [
  '月収達成型',
  '失敗回避型',
  'ロードマップ型',
  '比較型',
  '実体験型',
  '初心者安心型',
  '現実暴露型',
  '権威型',
  'チェックリスト型',
  'その他',
];

const emptyCaseInfo: CaseInfo = {
  productionMode: '未設定',
  modeDecisionReason: '',
  caseName: '',
  videoTheme: '',
  scenario: '',
  titleIdeas: '',
  thumbnailText: '',
  target: '',
  clientIntent: '',
  referenceVideoUrl: '',
  referenceChannelUrl: '',
  avoidExpressions: '',
  deliveryMemo: '',
};

const emptyCaseMemo: CaseMemo = {
  transcriptVideoUrl: '',
  youtubeTranscript: '',
  appealAnalysisResult: '',
  referenceThumbnailAnalysisResult: '',
  assumedTarget: '',
  targetPain: '',
  targetDesire: '',
  videoPromise: '',
  mainAppeal: '',
  subAppeal: '',
  avoidAppeal: '',
  sampleVideoUrl: '',
  sampleVideoTitle: '',
  sampleReferenceChannelUrl: '',
  sampleVideoSelectionReason: '',
  sampleThumbnailFeatures: '',
  generatedImageCheckResult: '',
  photoshopElementBreakdownResult: '',
};

const createEmptyCompetitor = (): CompetitorThumbnail => ({
  id: crypto.randomUUID(),
  quickJudge: '',
  quickMemo: '',
  searchWord: '',
  searchRank: '',
  researchDate: new Date().toISOString().slice(0, 10),
  videoTitle: '',
  videoUrl: '',
  videoId: '',
  channelName: '',
  subscribers: '',
  publishedAt: '',
  viewCount: '',
  likeCount: '',
  commentCount: '',
  duration: '',
  durationSec: '',
  highQualityThumbnailUrl: '',
  localSavePath: '',
  thumbnailText: '',
  thumbnailType: 'その他',
  thumbnailTypeDetail: '',
  mainAppeal: '',
  subAppeal: '',
  textColorDecoration: '',
  clickReason: '',
  suspiciousElements: '',
  nonSuspiciousElements: '',
  imitateGoodPoints: '',
  imitateBadPoints: '',
  appealCompatibility: '',
  memo: '',
  analysisResult: '',
  objectiveScore: 0,
  intuition: 1,
  caseFit: 1,
  practiceValue: 1,
  lowAiLook: 1,
  patternStrength: 1,
  adoptionStatus: '保留',
  thumbnailUrlError: '',
});

const createEmptySearchWordMemo = (word = ''): SearchWordMemo => ({
  id: crypto.randomUUID(),
  word,
  priority: 'A',
  researchCount: '10',
  thumbnailAppeal: '',
  memo: '',
  checked: false,
});

const workflowSteps = [
  { id: 'job-check', label: '0' },
  { id: 'case-info', label: '1' },
  { id: 'case-memo', label: '2' },
  { id: 'search-word', label: '3' },
  { id: 'youtube-candidates', label: '4' },
  { id: 'competitors', label: '5' },
  { id: 'evaluation', label: '6' },
  { id: 'analysis-prompt', label: '7' },
  { id: 'production-prompt', label: '8' },
  { id: 'generated-image-check', label: '9' },
];

const initialState: AppState = {
  jobPostingText: '',
  jobCheckResultText: '',
  caseInfo: emptyCaseInfo,
  caseMemo: emptyCaseMemo,
  searchWordMemos: [],
  n8nSettings: {
    webhookUrl: DEFAULT_N8N_WEBHOOK_URL,
    videoDetailWebhookUrl: DEFAULT_N8N_VIDEO_DETAIL_WEBHOOK_URL,
  },
  competitors: [],
};

function createFreshAppState(current?: AppState): AppState {
  return {
    ...initialState,
    caseInfo: { ...emptyCaseInfo },
    caseMemo: { ...emptyCaseMemo },
    searchWordMemos: [],
    n8nSettings: current?.n8nSettings
      ? { ...current.n8nSettings }
      : {
          webhookUrl: DEFAULT_N8N_WEBHOOK_URL,
          videoDetailWebhookUrl: DEFAULT_N8N_VIDEO_DETAIL_WEBHOOK_URL,
        },
    competitors: [],
  };
}

const caseInfoFields: FieldConfig<CaseInfo>[] = [
  { key: 'caseName', label: '案件名' },
  { key: 'videoTheme', label: '動画テーマ', multiline: true },
  { key: 'scenario', label: 'シナリオ・本文', multiline: true },
  { key: 'titleIdeas', label: 'タイトル案', multiline: true },
  { key: 'thumbnailText', label: 'サムネに入れたい文字', multiline: true },
  { key: 'target', label: 'ターゲット', multiline: true },
  { key: 'clientIntent', label: 'クライアントの意向', multiline: true },
  { key: 'referenceVideoUrl', label: '参考動画URL' },
  { key: 'referenceChannelUrl', label: '参考チャンネルURL' },
  { key: 'avoidExpressions', label: '避けたい表現', multiline: true },
  { key: 'deliveryMemo', label: '納品形式メモ', multiline: true },
];

const caseMemoFields: FieldConfig<CaseMemo>[] = [
  { key: 'assumedTarget', label: '想定ターゲット', multiline: true },
  { key: 'targetPain', label: 'ターゲットの悩み', multiline: true },
  { key: 'targetDesire', label: 'ターゲットの欲望', multiline: true },
  { key: 'videoPromise', label: '動画の約束', multiline: true },
  { key: 'mainAppeal', label: '主訴求', multiline: true },
  { key: 'subAppeal', label: '副訴求', multiline: true },
  { key: 'avoidAppeal', label: '避けるべき訴求', multiline: true },
];

const sampleTargetFields: FieldConfig<CaseMemo>[] = [
  { key: 'sampleVideoUrl', label: '仮の制作対象動画URL' },
  { key: 'sampleVideoTitle', label: '仮の制作対象タイトル', multiline: true },
  { key: 'sampleReferenceChannelUrl', label: '参考チャンネルURL' },
  { key: 'sampleVideoSelectionReason', label: 'この動画を選んだ理由', multiline: true },
  { key: 'sampleThumbnailFeatures', label: '参考にするサムネの特徴', multiline: true },
];

const competitorTextFields: FieldConfig<CompetitorThumbnail>[] = [
  { key: 'searchWord', label: '検索ワード' },
  { key: 'searchRank', label: '検索順位' },
  { key: 'researchDate', label: '調査日' },
  { key: 'videoTitle', label: '動画タイトル', multiline: true },
  { key: 'channelName', label: 'チャンネル名' },
  { key: 'subscribers', label: '登録者数' },
  { key: 'publishedAt', label: '公開日' },
  { key: 'viewCount', label: '再生回数' },
  { key: 'likeCount', label: 'いいね数' },
  { key: 'commentCount', label: 'コメント数' },
  { key: 'duration', label: '動画時間' },
  { key: 'durationSec', label: '動画時間秒数' },
  { key: 'localSavePath', label: 'ローカル保存パス' },
  { key: 'thumbnailText', label: 'サムネ文字', multiline: true },
  { key: 'mainAppeal', label: '主訴求', multiline: true },
  { key: 'subAppeal', label: '副訴求', multiline: true },
  { key: 'textColorDecoration', label: '文字・配色・装飾', multiline: true },
  { key: 'clickReason', label: 'クリックされそうな理由', multiline: true },
  { key: 'suspiciousElements', label: '怪しく見える要素', multiline: true },
  { key: 'nonSuspiciousElements', label: '怪しく見えない要素', multiline: true },
  { key: 'imitateGoodPoints', label: '真似してよい要素', multiline: true },
  { key: 'imitateBadPoints', label: '真似しない方がよい要素', multiline: true },
  { key: 'appealCompatibility', label: '本番訴求との相性', multiline: true },
  { key: 'memo', label: 'メモ', multiline: true },
];

function loadState(): AppState {
  try {
    const rawState = localStorage.getItem(STORAGE_KEY);
    if (!rawState) return initialState;
    const parsed = JSON.parse(rawState) as Partial<AppState>;
    return {
      jobPostingText: parsed.jobPostingText || '',
      jobCheckResultText: parsed.jobCheckResultText || '',
      caseInfo: { ...emptyCaseInfo, ...parsed.caseInfo },
      caseMemo: { ...emptyCaseMemo, ...parsed.caseMemo },
      searchWordMemos: Array.isArray(parsed.searchWordMemos)
        ? parsed.searchWordMemos.map((item) => ({ ...createEmptySearchWordMemo(), ...item }))
        : [],
      n8nSettings: {
        webhookUrl: parsed.n8nSettings?.webhookUrl || DEFAULT_N8N_WEBHOOK_URL,
        videoDetailWebhookUrl:
          parsed.n8nSettings?.videoDetailWebhookUrl || DEFAULT_N8N_VIDEO_DETAIL_WEBHOOK_URL,
      },
      competitors: Array.isArray(parsed.competitors)
        ? parsed.competitors.map((item) => ({ ...createEmptyCompetitor(), ...item }))
        : [],
    };
  } catch {
    return initialState;
  }
}

function loadProjects(): SavedProject[] {
  try {
    const rawProjects = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!rawProjects) return [];
    const parsed = JSON.parse(rawProjects);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is SavedProject => Boolean(item?.id && item?.name && item?.data))
      .map((item) => ({
        ...item,
        data: {
          ...createFreshAppState(),
          ...item.data,
          caseInfo: { ...emptyCaseInfo, ...item.data.caseInfo },
          caseMemo: { ...emptyCaseMemo, ...item.data.caseMemo },
          searchWordMemos: Array.isArray(item.data.searchWordMemos)
            ? item.data.searchWordMemos.map((memo) => ({ ...createEmptySearchWordMemo(), ...memo }))
            : [],
          n8nSettings: {
            webhookUrl: item.data.n8nSettings?.webhookUrl || DEFAULT_N8N_WEBHOOK_URL,
            videoDetailWebhookUrl:
              item.data.n8nSettings?.videoDetailWebhookUrl || DEFAULT_N8N_VIDEO_DETAIL_WEBHOOK_URL,
          },
          competitors: Array.isArray(item.data.competitors)
            ? item.data.competitors.map((competitor) => ({
                ...createEmptyCompetitor(),
                ...competitor,
              }))
            : [],
        },
      }));
  } catch {
    return [];
  }
}

function saveProjects(projects: SavedProject[]) {
  localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
}

function formatBackupTimestamp(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours(),
  )}${pad(date.getMinutes())}`;
}

function ClearFieldButton({ value, onClear }: { value: string; onClear: () => void }) {
  const disabled = !value.trim();

  function handleClear() {
    if (disabled) return;
    if (
      window.confirm('この欄の内容をクリアします。元に戻せない場合があります。よろしいですか？')
    ) {
      onClear();
    }
  }

  return (
    <button
      className="clear-field-button"
      type="button"
      onClick={handleClear}
      disabled={disabled}
    >
      この欄をクリア
    </button>
  );
}

function TextField({
  label,
  multiline,
  value,
  onChange,
}: {
  label: string;
  multiline?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {multiline ? (
        <>
          <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} />
          <div className="field-actions">
            <ClearFieldButton value={value} onClear={() => onChange('')} />
          </div>
        </>
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function CollapsibleTextareaField({
  label,
  help,
  value,
  onChange,
  placeholder,
  rows = 10,
  className = '',
  defaultOpen = true,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details className="collapsible-textarea-field" open={defaultOpen}>
      <summary>
        <span>{label}</span>
        <small>開く / 閉じる</small>
      </summary>
      <label className="field">
        {help && <p className="field-help">{help}</p>}
        <p className="hint">長文欄が邪魔な場合は閉じて進められます。</p>
        <textarea
          className={`long-textarea ${className}`.trim()}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={rows}
        />
        <div className="field-actions">
          <ClearFieldButton value={value} onClear={() => onChange('')} />
        </div>
      </label>
    </details>
  );
}

function fieldBlock<T>(
  config: FieldConfig<T>,
  value: string,
  onChange: (value: string) => void,
) {
  const key = String(config.key);
  const shouldShowUrlLinks = [
    'referenceVideoUrl',
    'referenceChannelUrl',
    'sampleVideoUrl',
    'sampleReferenceChannelUrl',
  ].includes(key);

  return (
    <div key={key} className="field-with-preview">
      <TextField
        label={config.label}
        multiline={config.multiline}
        value={value}
        onChange={onChange}
      />
      {shouldShowUrlLinks && <UrlPreview title={`${config.label}リンク`} value={value} />}
    </div>
  );
}

function extractUrls(value: string): string[] {
  const matches = value.match(/https?:\/\/[^\s,，]+/g) ?? [];
  return Array.from(new Set(matches.map((url) => url.trim())));
}

function UrlPreview({ title, value }: { title: string; value: string }) {
  const urls = extractUrls(value);

  if (urls.length === 0) {
    return <p className="url-preview-empty">{title}は未入力です。</p>;
  }

  return (
    <div className="url-preview">
      <strong>{title}</strong>
      <ol>
        {urls.map((url) => (
          <li key={url}>
            <div className="url-preview-row">
              <a href={url} target="_blank" rel="noreferrer">
                {url}
              </a>
              <UrlCopyButton url={url} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function UrlCopyButton({ url }: { url: string }) {
  const [message, setMessage] = useState('');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('コピーしました');
    } catch {
      setMessage('コピーに失敗しました。URLを手動でコピーしてください。');
    }
    window.setTimeout(() => setMessage(''), 1600);
  }

  return (
    <span className="url-copy-control">
      <button className="secondary-button url-copy-button" type="button" onClick={handleCopy}>
        コピー
      </button>
      {message && <span className="url-copy-message">{message}</span>}
    </span>
  );
}

function stepTwoChecklist(mode: ProductionMode): {
  intro: string;
  priorityItems: string[];
  optionalIntro?: string;
  optionalItems?: string[];
  emptyOkIntro?: string;
  emptyOkItems?: string[];
  note: string;
} {
  if (mode === '応募用サンプル制作モード') {
    return {
      intro: '最初に入れる：',
      priorityItems: ['仮の制作対象動画URL'],
      optionalIntro: 'あとで必要なら整理：',
      optionalItems: ['仮の制作対象タイトル', '参考にするサムネの特徴', 'この動画を選んだ理由'],
      emptyOkIntro: 'ステップ5で整理できるので空欄でもOK：',
      emptyOkItems: ['仮の制作対象タイトル', '参考にするサムネの特徴', 'この動画を選んだ理由', '文字起こし全文', '台本全文'],
      note: '応募用サンプルでは、ステップ2は仮動画URLの控えとして軽く使えばOKです。タイトルやサムネ特徴は、ステップ5で動画を登録した後や、個別サムネ分析の結果を見てから整理すれば大丈夫です。',
    };
  }
  if (mode === '参考チャンネル再現型モード') {
    return {
      intro: '最初に入れる：',
      priorityItems: ['参考チャンネルURL', '仮の制作対象動画URL'],
      optionalIntro: 'あとで必要なら整理：',
      optionalItems: ['仮の制作対象タイトル', '参考にするサムネの特徴', 'この動画を選んだ理由'],
      emptyOkIntro: 'ステップ5で整理できるので空欄でもOK：',
      emptyOkItems: ['仮の制作対象タイトル', '参考にするサムネの特徴', 'この動画を選んだ理由', '文字起こし全文', '台本全文'],
      note: '参考チャンネル再現型では、ステップ2は参考チャンネルURLと仮動画URLを置く場所として使えばOKです。タイトルやサムネ特徴は、ステップ5で動画を登録した後や、個別サムネ分析の結果を見てから整理すれば大丈夫です。',
    };
  }
  if (mode === '未設定') {
    return {
      intro: '制作モードが未設定です。',
      priorityItems: [],
      note: 'まずステップ1で制作モードを選ぶと、どの入力欄を優先すべきか分かりやすくなります。',
    };
  }
  return {
    intro: 'このモードで優先して入力するもの：',
    priorityItems: ['制作対象のYouTube動画URL', '動画タイトル', '文字起こし / 台本 / 内容メモ', '主訴求・サムネに入れたい文字'],
    note: '本番制作では、クライアントから支給された動画情報を中心に入力してください。',
  };
}

function stepTwoFieldMeta(mode: ProductionMode, key: keyof CaseMemo): { badge: string; help?: string } {
  if (mode === '応募用サンプル制作モード') {
    const meta: Partial<Record<keyof CaseMemo, { badge: string; help?: string }>> = {
      sampleVideoUrl: { badge: '必須' },
      sampleVideoTitle: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。',
      },
      sampleReferenceChannelUrl: { badge: '任意', help: '参考チャンネル型案件なら入力推奨です。' },
      sampleVideoSelectionReason: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。',
      },
      sampleThumbnailFeatures: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。後で文字の大きさ、色、構図、人物や図解の有無などをメモしてください。',
      },
      transcriptVideoUrl: {
        badge: '今回は空欄でOK',
        help: '応募用サンプル制作モードでは、ここは空欄でOKです。仮の制作対象動画URLが入力されていれば、それを今回分析に使う動画URLとして扱います。',
      },
      youtubeTranscript: {
        badge: '任意',
        help: '応募用サンプルでは、文字起こし全文は必須ではありません。タイトル・既存サムネ・概要欄・動画冒頭メモだけでも進められます。',
      },
    };
    return meta[key] ?? { badge: '任意' };
  }
  if (mode === '参考チャンネル再現型モード') {
    const meta: Partial<Record<keyof CaseMemo, { badge: string; help?: string }>> = {
      sampleReferenceChannelUrl: { badge: '必須' },
      sampleVideoUrl: { badge: '必須' },
      sampleVideoTitle: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。',
      },
      sampleThumbnailFeatures: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。後で文字の大きさ、色、構図、人物や図解の有無などをメモしてください。',
      },
      sampleVideoSelectionReason: {
        badge: '5で整理',
        help: 'ステップ5の動画登録・個別サムネ分析で整理できるので、今は空欄でもOKです。',
      },
      transcriptVideoUrl: {
        badge: '今回は空欄でOK',
        help: '参考チャンネル再現型モードでは、ここは空欄でOKです。本番動画が支給された場合だけ入力してください。仮の制作対象動画URLが入力されていれば、それを今回分析に使う動画URLとして扱います。',
      },
      youtubeTranscript: {
        badge: '任意',
        help: '文字起こし全文は必須ではありません。既存サムネ・動画タイトル・概要欄・動画冒頭メモから分かる内容だけでも進められます。',
      },
    };
    return meta[key] ?? { badge: '任意' };
  }
  if (mode === '本番動画制作モード') {
    const meta: Partial<Record<keyof CaseMemo, { badge: string; help?: string }>> = {
      transcriptVideoUrl: { badge: '必須' },
      youtubeTranscript: { badge: '任意', help: '文字起こし・台本は任意ですが、入力すると訴求整理の精度が上がります。' },
      sampleVideoUrl: {
        badge: '今回は空欄でOK',
        help: '本番動画制作モードでは、仮の制作対象欄は基本的に使いません。参考動画を仮に置きたい場合だけ入力してください。',
      },
      sampleVideoTitle: { badge: '今回は空欄でOK' },
      sampleReferenceChannelUrl: { badge: '任意' },
      sampleVideoSelectionReason: { badge: '任意' },
      sampleThumbnailFeatures: { badge: '任意' },
    };
    return meta[key] ?? { badge: '任意' };
  }
  return { badge: '未設定' };
}

function FieldLabelWithBadge({ label, badge }: { label: string; badge: string }) {
  return (
    <span className="field-label-with-badge">
      <span>{label}</span>
      <span className={`input-priority-badge priority-${badge.replace(/\s/g, '')}`}>{badge}</span>
    </span>
  );
}

function productionModeDescription(mode: ProductionMode): string {
  if (mode === '未設定') {
    return '制作モードが未設定です。今回作るものが「本番動画」なのか「応募用サンプル」なのか「参考チャンネル再現型」なのかを選んでください。';
  }
  if (mode === '応募用サンプル制作モード') {
    return 'まだ本番動画は支給されていないため、参考チャンネルや参考動画を仮の制作対象として使い、応募用ポートフォリオ・サンプルを作る前提で進めます。';
  }
  if (mode === '参考チャンネル再現型モード') {
    return '案件文の要望と、実際に作る仮の動画は別物として扱います。参考チャンネルの伸びている動画やサムネ傾向を参考にして、雰囲気・構図・文字の強さを再現する方向で進めます。ただし丸パクリは避けます。';
  }
  return 'クライアントから具体的な動画テーマ・タイトル・素材が支給されている前提で進めます。ステップ1の情報は、そのまま本番サムネ制作の前提になります。';
}

function productionModeUnsetWarning(): string {
  return '制作モードが未設定のため、このプロンプトの前提がズレる可能性があります。先にステップ1で制作モードを選んでください。';
}

function productionModeCopyConfirmMessage(): string {
  return '制作モードが未設定です。このままコピーすると、本番制作・応募用サンプル・参考チャンネル再現型の前提が曖昧になります。先に制作モードを設定することをおすすめします。このままコピーしますか？';
}

function isSampleProductionMode(mode: ProductionMode): boolean {
  return mode === '応募用サンプル制作モード' || mode === '参考チャンネル再現型モード';
}

function getAnalysisVideoUrl(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  if (caseInfo.productionMode === '本番動画制作モード') return caseMemo.transcriptVideoUrl.trim();
  if (isSampleProductionMode(caseInfo.productionMode)) {
    return caseMemo.transcriptVideoUrl.trim() || caseMemo.sampleVideoUrl.trim();
  }
  return caseMemo.transcriptVideoUrl.trim() || caseMemo.sampleVideoUrl.trim();
}

function stepTwoModeDescription(caseInfo: CaseInfo): string {
  if (caseInfo.productionMode === '応募用サンプル制作モード') {
    return '応募用サンプル制作モード：ステップ2は仮動画URLの控えとして軽く使えばOKです。まずは仮の制作対象動画URLだけ入力して、ステップ5の「動画URLだけでクイック追加」へ進んでください。仮の制作対象タイトル・参考にするサムネの特徴・選んだ理由は、ステップ5で動画を登録した後や、個別サムネ分析の結果を見てから整理すれば大丈夫です。';
  }
  if (caseInfo.productionMode === '参考チャンネル再現型モード') {
    return '参考チャンネル再現型モード：ステップ2は参考チャンネルURLと仮動画URLを置く場所として使えばOKです。まずは参考チャンネルURLと仮の制作対象動画URLを入力し、ステップ5の「動画URLだけでクイック追加」へ進んでください。タイトルやサムネ特徴は、ステップ5で動画を登録した後や、個別サムネ分析の結果を見てから整理すれば大丈夫です。';
  }
  if (caseInfo.productionMode === '未設定') {
    return '制作モードが未設定です。本番動画を扱うのか、応募用サンプルや参考チャンネル再現型として仮動画を扱うのかをステップ1で選ぶと、この工程の前提が分かりやすくなります。';
  }
  return '本番動画制作モード：クライアントから支給された動画URL・タイトル・台本・文字起こしを入力してください。';
}

function promptLine(label: string, value: string): string {
  return `${label}: ${value || '未入力'}`;
}

function optionalPromptLine(label: string, value: string): string | null {
  const trimmedValue = value.trim();
  return trimmedValue ? `${label}: ${trimmedValue}` : null;
}

function buildJobPostingCheckPrompt(jobPostingText: string): string {
  const trimmedText = jobPostingText.trim();

  if (!trimmedText) {
    return `案件文が未入力です。
クラウドワークスなどの案件文を貼り付けてから、このプロンプトを使ってください。`;
  }

  return `あなたはクラウドワークスなどの案件文を読み取り、応募前の判断と制作要件整理を行うアシスタントです。
以下の案件文を分析してください。

目的は、すぐに応募文を書くことではなく、
「この案件に応募してよいか」
「制作前に何を確認すべきか」
「ステップ1以降に入力すべき制作情報は何か」
を整理することです。

以下の形式で出力してください。

## 1. 案件の概要
- 案件種別：
- 制作物：
- 想定ジャンル：
- 単発 / 継続：
- クライアントが求めていそうなこと：

## 2. 応募おすすめ度
A / B / C で判定してください。

A：条件が良く、応募候補にしてよい
B：応募してもよいが、確認事項あり
C：避けた方がよい、または慎重に判断すべき

作業コスパも判定に反映してください。
特に以下のような案件は、応募おすすめ度を甘くしすぎないでください。
- 初回テスト単価が極端に安い
- 通常単価も低い
- 動画視聴込みなのに報酬が安い
- Photoshop使用必須なのに単価が安い
- 即レスや修正即対応を強く求めている
- 修正回数が不明
- PSDや元データ納品が必要なのに報酬が低い
- 著作権譲渡ありだが実績掲載可否が不明
- 継続案件と書いてあるが本数や条件が不明

判定：
理由：

## 3. 地雷リスク
低 / 中 / 高 で判定してください。

見るポイント：
- 単価が安すぎないか
- 修正無制限っぽくないか
- テスト制作無料ではないか
- 詳細は契約後など不透明ではないか
- 納期が短すぎないか
- PSDや元データ納品なのに報酬が低すぎないか
- 実績掲載不可など不利な条件がないか
- 初心者歓迎をエサにしていないか
- 作業時間・動画視聴・修正対応を考えると時給が低すぎないか
- 継続案件と書いてあるが条件が不透明ではないか

判定：
気になる点：

## 4. 制作要件の整理
分かる範囲で整理してください。

- 制作サイズ：
- 納品形式：
- 必要ツール：
- 参考画像 / 参考チャンネル：
- 必要枚数：
- 納期：
- 修正回数：
- 報酬：
- PSD / Canva / 元データ納品の有無：
- 実績掲載可否：

不明な項目は「不明」と書いてください。

## 推奨制作モード判定
案件文を見て、このアプリではどの制作モードで進めるのがよいか判定してください。

判定ルール：
- 本番動画URL、台本、文字起こし、確定タイトル、動画内容が支給されており、本番納品用のサムネ制作依頼なら「本番動画制作モード」を推奨してください。
- 正式依頼前、応募前サンプル、ポートフォリオ用、提案用、練習用で、本番動画URLや台本が支給されておらず、参考チャンネル指定も強くない場合は「応募用サンプル制作モード」を推奨してください。
- 参考チャンネルURL、「参考チャンネル程度の品質」「このチャンネル風」「参考サムネに寄せる」などの指定があり、本番動画情報より参考チャンネルの傾向把握が重要な場合は「参考チャンネル再現型モード」を推奨してください。
- 複合ケースでは、1. 本番動画情報が明確に支給されている場合は本番動画制作モード、2. 参考チャンネル指定が強い場合は参考チャンネル再現型モード、3. 本番動画情報がなくサンプル目的なら応募用サンプル制作モード、4. 判断不能なら未設定または確認推奨、の優先順位で判定してください。
- 応募用サンプル目的でも、参考チャンネル指定が強い場合は「参考チャンネル再現型モード」を優先し、補足に「応募用サンプルとして使う」と書いてください。
- 案件文だけでは判断できない場合は無理に断定せず、「未設定」として、確認すべき情報を書いてください。

以下の形式で出力してください。

- 推奨制作モード：
- 判定理由：
- 補足：
- 迷う場合の扱い：

## 5. ステップ1に入力できそうな情報
このアプリのステップ1に転記しやすい形で整理してください。
※ここは人間が確認するための整理です。アプリ反映用の短いデータは最後の「## 10. ステップ1反映用データ」にまとめてください。

- 動画テーマ：
- タイトル案：
- 本番の主訴求：
- 本番の副訴求：
- 想定ターゲット：
- ターゲットの悩み：
- ターゲットの欲望：
- 動画の約束：
- 避けたい表現：
- クライアント意向：

案件文から分からない項目は「未確定」と書いてください。
推測で補う場合は、必ず「推測」と明記してください。

## 6. 応募前に確認すべき質問
クライアントに確認した方がよい質問を箇条書きで出してください。

例：
- 納品形式はPNG/JPGのみか、PSDも必要か
- 修正回数は何回までか
- 参考にしたいサムネやチャンネルはあるか
- 実績掲載は可能か
- 1枚あたりの単価か、複数枚まとめての単価か

## 7. 応募するなら押し出すべき強み
この案件に応募する場合、応募文で何をアピールするとよいか整理してください。

- アピールすべき点：
- 避けた方がよい言い方：
- 応募文の方向性：

## 8. 作業コスパ判定
この案件を実際に受けた場合の作業負担とコスパを判定してください。

見るポイント：
- 動画視聴込みの作業か
- 1枚あたりの想定作業時間
- 報酬から見た時給換算の目安
- テスト制作の単価が通常単価より不当に低くないか
- 即レス要求の重さ
- 修正即対応の負担
- 修正回数が不明なリスク
- PSD / Canva / 元データ納品がある場合の負担
- 著作権譲渡と実績掲載可否の関係
- 実績作りとして受ける価値
- 継続案件として受ける価値

以下の形式で出力してください。

- 1件あたりの想定作業：
- 動画視聴が必要か：
- 想定作業時間：
- 時給換算の目安：
- 消耗度：低 / 中 / 高
- 実績作りとして受ける価値：高 / 中 / 低
- 継続案件として受ける価値：高 / 中 / 低
- コスパ面の気になる点：
- 受けるなら条件：

## 9. 最終判断
この案件は応募候補にするべきか、短く結論を出してください。
以下の観点も含めてください。
- 応募候補にするべきか
- 実績作りとしてならありか
- 継続案件としては割に合うか
- 応募するなら何を確認してからにするべきか

## 10. ステップ1反映用データ
このブロックは、アプリのステップ1へ転記しやすいように、短く整理してください。

重要：
- 未確定の項目でも、作業を進めるための仮入力として使える内容があれば入れてください。
- 推測で補う場合は、必ず「推測」と明記してください。
- 本当に情報がない場合だけ空欄または「未確定」としてください。
- 「未確定。推測：〇〇」のように、推測内容がある場合は、ステップ1で使えるように具体的に書いてください。
- 参考チャンネルがある案件では、参考チャンネルから推測できるジャンル・ターゲット・サムネ方向性を仮入力として整理してください。
- 参考チャンネル再現型の案件では、動画ごとの主訴求が未確定でも、「参考チャンネル風の見やすさ・専門感・信頼感」など、制作方針として使える情報を入れてください。
- 推奨制作モード判定の結果を、制作モードと制作モード判定理由に反映してください。

各項目の書き方：
- 案件名：案件文から短く分かる名前を作ってください。例：住宅系YouTubeサムネ制作案件
- 制作モード：上の「推奨制作モード判定」の推奨結果を入れてください。具体的な動画テーマ・タイトル・素材が支給されている場合は「本番動画制作モード」、応募前にサンプルを作る場合は「応募用サンプル制作モード」、具体動画はないが参考チャンネルが提示されている場合は「参考チャンネル再現型モード」としてください。参考チャンネルがあり、応募用サンプルを作る前提なら「参考チャンネル再現型モード」を優先してください。
- 制作モード判定理由：制作モードを選んだ理由を1〜2文で短く書いてください。参考チャンネル指定を優先した場合は「主目的は応募用サンプルだが、制作方法としては参考チャンネル再現型が適している」のように補足してください。
- 動画テーマ：具体動画が不明でも、参考チャンネルや案件文から推測できるジャンルを書いてください。例：住宅・間取り・不動産系YouTube動画（推測）
- タイトル案：案件文にタイトルがなければ空欄または「未確定」。参考動画を仮に使う必要がある場合は「未確定。参考チャンネルの伸びている動画から仮設定」のように書いてください。
- サムネに入れたい文字：案件文にサムネ文字の指定がある場合は入れてください。指定がない場合は「未確定」としてください。参考チャンネル再現型の場合は「未確定。参考チャンネルの伸びている動画から仮設定」のように書いてください。
- 本番の主訴求：動画ごとに変わる場合は「未確定。動画ごとの内容に合わせて設定」と書いてください。ただし、案件文や参考チャンネルから分かる大方向があれば書いてください。
- 本番の副訴求：参考チャンネル型の場合は、参考チャンネルから読み取れる補助訴求を入れてください。例：参考チャンネル風の見やすさ・専門感・信頼感
- 想定ターゲット：推測でもよいので入れてください。例：住宅購入・家づくり・間取りに興味がある視聴者（推測）
- ターゲットの悩み：推測でよいので入れてください。例：家づくりや間取りで失敗したくない
- ターゲットの欲望：推測でよいので入れてください。例：住宅選びで損しない判断材料がほしい
- 動画の約束：具体動画が不明なら「未確定。動画ごとに変わる」と書いてください。仮説があるなら補足してください。
- 避けたい表現：案件文に禁止事項がある場合は反映してください。参考チャンネル型では、丸パクリ、誇張表現、断定しすぎる表現も入れてください。
- クライアント意向：案件文から読み取れる要求を短くまとめてください。例：動画内容に沿ったサムネ。参考チャンネル程度の品質。Photoshop使用。即レス・修正対応。
- 参考動画URL：案件文に具体的な参考動画URLがある場合は入れてください。なければ空欄または未確定。
- 参考チャンネルURL：案件文に参考チャンネルURLがある場合は入れてください。複数ある場合は改行またはカンマ区切りで入れてください。
- 案件タイプ：案件文の性質・分類です。制作モードはアプリ上でどう制作を進めるか、案件タイプは案件文の分類として役割を分けてください。以下から近いものを入れてください。複数可です。具体動画制作型 / 参考チャンネル再現型 / 継続クリエイター募集型 / 情報不足型 / バナー/商品画像型 / LP/デザイン制作型 / その他。具体動画の内容はないが参考チャンネルがある案件は「参考チャンネル再現型 / 継続クリエイター募集型 / 情報不足型」のようにしてください。
- 次にやること：ステップ1以降で何をすべきかを書いてください。参考チャンネル型の場合は「参考チャンネルの伸びている動画を仮の制作対象として選ぶ」「参考チャンネルのサムネ傾向を分析する」「その動画を使ってポートフォリオ用サンプルを作る」などを入れてください。

以下の形式で出力してください。見出し名と項目名は変更しないでください。

案件名：
制作モード：
制作モード判定理由：
動画テーマ：
タイトル案：
サムネに入れたい文字：
本番の主訴求：
本番の副訴求：
想定ターゲット：
ターゲットの悩み：
ターゲットの欲望：
動画の約束：
避けたい表現：
クライアント意向：
参考動画URL：
参考チャンネルURL：
案件タイプ：
次にやること：

## 案件文
${trimmedText}`;
}

const JOB_CHECK_STEP1_LABELS = [
  '案件名',
  '推奨制作モード',
  '制作モード',
  '制作モード判定理由',
  '判定理由',
  '動画テーマ',
  'タイトル案',
  'サムネに入れたい文字',
  '本番の主訴求',
  '本番の副訴求',
  '想定ターゲット',
  'ターゲットの悩み',
  'ターゲットの欲望',
  '動画の約束',
  '避けたい表現',
  'クライアント意向',
  '参考動画URL',
  '参考チャンネルURL',
  '案件タイプ',
  '次にやること',
];

function normalizeProductionMode(value: string): ProductionMode | '' {
  if (value.includes('参考チャンネル再現型モード')) return '参考チャンネル再現型モード';
  if (value.includes('応募用サンプル制作モード')) return '応募用サンプル制作モード';
  if (value.includes('本番動画制作モード')) return '本番動画制作モード';
  return '';
}

function extractStepOneReflectionBlock(text: string): string {
  const match = text.match(/(?:^|\n)##\s*10\.\s*ステップ1反映用データ\s*\n([\s\S]*?)(?=\n##\s|$)/);
  return match?.[1]?.trim() || '';
}

function extractJobCheckField(text: string, label: string): string {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const otherLabels = JOB_CHECK_STEP1_LABELS
    .filter((name) => name !== label)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const pattern = new RegExp(
    `(?:^|\\n)\\s*(?:[-*・]\\s*)?${escapedLabel}\\s*[:：]\\s*([\\s\\S]*?)(?=\\n\\s*(?:[-*・]\\s*)?(?:${otherLabels})\\s*[:：]|\\n##\\s|$)`,
    'm',
  );
  const match = text.match(pattern);
  if (!match?.[1]) return '';

  const value = match[1].trim();
  const normalizedUnknown = value.replace(/[。.\s]/g, '');
  if (!value || normalizedUnknown === '未確定' || normalizedUnknown === '不明') return '';
  return value.replace(/^[\s-・*]+/, '').trim();
}

function extractStepOneDraftFromJobCheck(text: string) {
  const reflectionBlock = extractStepOneReflectionBlock(text);
  const sourceText = reflectionBlock || text;

  return {
    caseName: extractJobCheckField(sourceText, '案件名'),
    productionMode: normalizeProductionMode(
      extractJobCheckField(sourceText, '制作モード') || extractJobCheckField(text, '推奨制作モード'),
    ),
    productionModeReason:
      extractJobCheckField(sourceText, '制作モード判定理由') || extractJobCheckField(text, '判定理由'),
    videoTheme: extractJobCheckField(sourceText, '動画テーマ'),
    titleIdeas: extractJobCheckField(sourceText, 'タイトル案'),
    thumbnailText: extractJobCheckField(sourceText, 'サムネに入れたい文字'),
    mainAppeal: extractJobCheckField(sourceText, '本番の主訴求'),
    subAppeal: extractJobCheckField(sourceText, '本番の副訴求'),
    assumedTarget: extractJobCheckField(sourceText, '想定ターゲット'),
    targetPain: extractJobCheckField(sourceText, 'ターゲットの悩み'),
    targetDesire: extractJobCheckField(sourceText, 'ターゲットの欲望'),
    videoPromise: extractJobCheckField(sourceText, '動画の約束'),
    avoidExpressions: extractJobCheckField(sourceText, '避けたい表現'),
    clientIntent: extractJobCheckField(sourceText, 'クライアント意向'),
    referenceVideoUrl: extractJobCheckField(sourceText, '参考動画URL'),
    referenceChannelUrl: extractJobCheckField(sourceText, '参考チャンネルURL'),
  };
}

function normalizePriority(value: string): SearchPriority {
  const match = value.toUpperCase().match(/[ABC]/);
  return match ? (match[0] as SearchPriority) : 'A';
}

function cleanupCell(value: string): string {
  return value
    .replace(/\*\*/g, '')
    .replace(/^[-・\s]+/, '')
    .trim();
}

function pickFirstContentLine(value: string): string {
  return cleanupCell(value.split(/\r?\n/).find((line) => line.trim()) ?? '');
}

function extractThumbnailTypeName(value: string): string {
  const trimmedValue = value.trim();
  const boldMatch = trimmedValue.match(/\*\*(.+?)\*\*/);
  if (boldMatch) return cleanupCell(boldMatch[1]);
  return pickFirstContentLine(trimmedValue);
}

function normalizeCategory(value: string): string {
  return value.includes('優先キーワード') ? '優先キーワード' : value;
}

function looksLikeHeader(cells: string[]): boolean {
  const joined = cells.join(' ');
  return (
    joined.includes('分類') &&
    joined.includes('検索ワード') &&
    joined.includes('狙い') &&
    joined.includes('優先度')
  );
}

function looksLikeSeparator(cells: string[]): boolean {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
}

function parseSearchWordRow(cells: string[]): ExtractedSearchWord | null {
  const cleanedCells = cells.map(cleanupCell).filter(Boolean);
  if (cleanedCells.length < 4 || looksLikeHeader(cleanedCells) || looksLikeSeparator(cleanedCells)) {
    return null;
  }

  const priorityIndex = cleanedCells.findIndex((cell) => /^[ABC]$/i.test(cell));
  const priority =
    priorityIndex >= 0
      ? normalizePriority(cleanedCells[priorityIndex])
      : normalizePriority(cleanedCells[cleanedCells.length - 1] ?? '');
  const cellsWithoutPriority =
    priorityIndex >= 0
      ? cleanedCells.filter((_, index) => index !== priorityIndex)
      : cleanedCells.slice(0, -1);

  if (cellsWithoutPriority.length === 2 || cellsWithoutPriority.length === 3) {
    return {
      category: '',
      rank: '',
      word: cellsWithoutPriority[0],
      intent: '',
      thumbnailAppeal: cellsWithoutPriority[1],
      priority,
    };
  }

  if (cellsWithoutPriority.length < 4) return null;

  const hasRank = /^\d+$/.test(cellsWithoutPriority[0]);
  const hasCategoryAndRank = cellsWithoutPriority.length >= 5 && /^\d+$/.test(cellsWithoutPriority[1]);

  return {
    category: normalizeCategory(
      hasCategoryAndRank ? cellsWithoutPriority[0] : hasRank ? '' : cellsWithoutPriority[0],
    ),
    rank: hasCategoryAndRank ? cellsWithoutPriority[1] : hasRank ? cellsWithoutPriority[0] : '',
    word: hasCategoryAndRank ? cellsWithoutPriority[2] : hasRank ? cellsWithoutPriority[1] : cellsWithoutPriority[1],
    intent: hasCategoryAndRank ? cellsWithoutPriority[3] : hasRank ? cellsWithoutPriority[2] : cellsWithoutPriority[2],
    thumbnailAppeal: hasCategoryAndRank ? cellsWithoutPriority[4] : hasRank ? cellsWithoutPriority[3] : cellsWithoutPriority[3],
    priority,
  };
}

function extractSearchWordCandidates(text: string): ExtractedSearchWord[] {
  const prioritySectionMatch = text.match(/最初に検索すべき優先キーワード10個[\s\S]*$/);
  const sourceText = prioritySectionMatch?.[0] ?? text;
  const lines = sourceText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const results: ExtractedSearchWord[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (/^\d+$/.test(line)) {
      const word = cleanupCell(lines[index + 1] ?? '');
      const intent = cleanupCell(lines[index + 2] ?? '');
      const thumbnailAppeal = cleanupCell(lines[index + 3] ?? '');
      const priorityLine = cleanupCell(lines[index + 4] ?? '');
      if (word && intent && thumbnailAppeal) {
        results.push({
          category: prioritySectionMatch ? '優先キーワード' : '',
          rank: line,
          word,
          intent,
          thumbnailAppeal,
          priority: normalizePriority(priorityLine),
        });
        index += /^[ABC]$/i.test(priorityLine) ? 4 : 3;
      }
      continue;
    }

    if (line.includes('|')) {
      const cells = line
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|');
      const parsed = parseSearchWordRow(cells);
      if (parsed) results.push(parsed);
      continue;
    }

    const tabCells = line.split('\t');
    if (tabCells.length >= 2) {
      const parsed = parseSearchWordRow(tabCells);
      if (parsed) results.push(parsed);
      continue;
    }

    const spacedCells = line.split(/\s{2,}/);
    if (spacedCells.length >= 4) {
      const parsed = parseSearchWordRow(spacedCells);
      if (parsed) results.push(parsed);
    }
  }

  const uniqueResults = new Map<string, ExtractedSearchWord>();
  results.forEach((item) => {
    const key = item.word.trim().toLowerCase();
    if (key && !uniqueResults.has(key)) {
      uniqueResults.set(key, item);
    }
  });

  return [...uniqueResults.values()];
}

function extractYouTubeVideoId(value: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return '';

  try {
    const url = new URL(trimmedValue);
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtube.com') {
      const watchId = url.searchParams.get('v');
      if (watchId) return watchId;

      const pathParts = url.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'shorts' && pathParts[1]) return pathParts[1];
      if (pathParts[0] === 'embed' && pathParts[1]) return pathParts[1];
    }

    if (host === 'youtu.be') {
      return url.pathname.split('/').filter(Boolean)[0] ?? '';
    }
  } catch {
    const directId = trimmedValue.match(/^[a-zA-Z0-9_-]{11}$/);
    if (directId) return directId[0];
  }

  return '';
}

function buildYouTubeThumbnailUrls(videoId: string): { label: string; url: string }[] {
  if (!videoId) return [];
  return [
    { label: 'maxresdefault', url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` },
    { label: 'sddefault', url: `https://i.ytimg.com/vi/${videoId}/sddefault.jpg` },
    { label: 'hqdefault', url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` },
    { label: 'mqdefault', url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` },
    { label: 'default', url: `https://i.ytimg.com/vi/${videoId}/default.jpg` },
  ];
}

function getThumbnailLabelFromUrl(videoId: string, url: string): string {
  return buildYouTubeThumbnailUrls(videoId).find((candidate) => candidate.url === url)?.label ?? '未選択';
}

function checkImageExists(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = `${url}${url.includes('?') ? '&' : '?'}check=${Date.now()}`;
  });
}

function openThumbnailUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function parseJapaneseNumber(value: string): number | null {
  const normalizedValue = value
    .replace(/,/g, '')
    .replace(/[人回再生登録者数\s]/g, '')
    .trim();

  if (!normalizedValue) return null;

  const match = normalizedValue.match(/^(\d+(?:\.\d+)?)(万)?$/);
  if (!match) return null;

  const numberValue = Number(match[1]);
  if (!Number.isFinite(numberValue)) return null;

  return match[2] === '万' ? numberValue * 10000 : numberValue;
}

function parsePublishedDate(value: string, baseDate = new Date()): Date | null {
  const trimmedValue = value.trim();
  if (!trimmedValue) return null;

  const relativeMatch = trimmedValue.match(/^(\d+)\s*(日|週間|週|か月|ヶ月|月|年)前$/);
  if (relativeMatch) {
    const amount = Number(relativeMatch[1]);
    const unit = relativeMatch[2];
    const date = new Date(baseDate);
    if (unit === '日') date.setDate(date.getDate() - amount);
    if (unit === '週間' || unit === '週') date.setDate(date.getDate() - amount * 7);
    if (unit === 'か月' || unit === 'ヶ月' || unit === '月') date.setMonth(date.getMonth() - amount);
    if (unit === '年') date.setFullYear(date.getFullYear() - amount);
    return date;
  }

  const dateMatch = trimmedValue.match(/^(\d{4})[/-年](\d{1,2})[/-月](\d{1,2})日?$/);
  if (dateMatch) {
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]) - 1;
    const day = Number(dateMatch[3]);
    const date = new Date(year, month, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(trimmedValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatNumber(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '計算不可' : Math.round(value).toLocaleString('ja-JP');
}

function formatCandidateNumber(value?: number): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? value.toLocaleString('ja-JP')
    : '未取得';
}

function formatDuration(value?: string, seconds?: number): string {
  if (typeof seconds === 'number' && Number.isFinite(seconds)) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    return hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
      : `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
  }
  return value || '未取得';
}

function formatDateOnly(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

function isN8nYouTubeCandidate(value: unknown): value is N8nYouTubeCandidate {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<N8nYouTubeCandidate>;
  return (
    typeof candidate.videoId === 'string' &&
    typeof candidate.videoUrl === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.channelTitle === 'string' &&
    typeof candidate.query === 'string'
  );
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function numberOrStringValue(value: unknown): number | string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) return value;
  return undefined;
}

function nullableNumberOrStringValue(value: unknown): number | string | null | undefined {
  if (value === null) return null;
  return numberOrStringValue(value);
}

function normalizeN8nVideoDetailResponse(
  responseData: unknown,
  fallbackVideoUrl: string,
): NormalizedN8nVideoDetail | null {
  const rawData = Array.isArray(responseData) ? responseData[0] : responseData;
  if (typeof rawData !== 'object' || rawData === null) return null;

  const data = rawData as Record<string, unknown>;
  const rawVideoUrl = stringValue(data.videoUrl) || fallbackVideoUrl;
  const videoId = stringValue(data.videoId) || extractYouTubeVideoId(rawVideoUrl);
  const thumbnail =
    stringValue(data.thumbnail) || buildYouTubeThumbnailUrls(videoId)[0]?.url || '';
  const missingFields: string[] = [];

  if (!videoId && !rawVideoUrl) missingFields.push('videoId/videoUrl');
  if (!stringValue(data.title)) missingFields.push('title');
  if (!stringValue(data.thumbnail) && !videoId) missingFields.push('thumbnail/videoId');

  if (!videoId && !rawVideoUrl) return null;

  return {
    topic: stringValue(data.topic),
    query: stringValue(data.query),
    searchedAt: stringValue(data.searchedAt),
    videoId,
    videoUrl: rawVideoUrl,
    title: stringValue(data.title),
    channelTitle: stringValue(data.channelTitle),
    channelId: stringValue(data.channelId),
    publishedAt: stringValue(data.publishedAt),
    viewCount: numberOrStringValue(data.viewCount),
    likeCount: numberOrStringValue(data.likeCount),
    commentCount: numberOrStringValue(data.commentCount),
    subscriberCount: nullableNumberOrStringValue(data.subscriberCount),
    hiddenSubscriberCount:
      typeof data.hiddenSubscriberCount === 'boolean' ? data.hiddenSubscriberCount : undefined,
    channelViewCount: nullableNumberOrStringValue(data.channelViewCount),
    channelVideoCount: nullableNumberOrStringValue(data.channelVideoCount),
    viewSubscriberRatio: nullableNumberOrStringValue(data.viewSubscriberRatio),
    duration: stringValue(data.duration),
    durationSec: numberOrStringValue(data.durationSec),
    thumbnail,
    missingFields,
  };
}

function buildReferenceAnalysis(item: CompetitorThumbnail) {
  const subscribers = parseJapaneseNumber(item.subscribers);
  const views = parseJapaneseNumber(item.viewCount);
  const researchDate = parsePublishedDate(item.researchDate) ?? new Date();
  const publishedDate = parsePublishedDate(item.publishedAt, researchDate);
  const elapsedDays =
    publishedDate === null
      ? null
      : Math.max(1, Math.floor((researchDate.getTime() - publishedDate.getTime()) / 86400000));
  const subscriberRatio = subscribers && views !== null ? views / subscribers : null;
  const viewsPerDay = views !== null && elapsedDays !== null ? views / elapsedDays : null;
  const isVerySmallChannel = subscribers !== null && subscribers < 100;
  const hasVeryLowViews = views !== null && views < 300;

  const ratioLabel =
    subscriberRatio === null
      ? '判断保留'
      : subscriberRatio >= 5
        ? 'かなり強い'
        : subscriberRatio >= 3
          ? '強い'
          : subscriberRatio >= 1
            ? '候補に入れてよい'
            : 'サムネが良い時だけ参考';

  const recencyLabel =
    elapsedDays === null
      ? '判断保留'
      : elapsedDays <= 90
        ? '新しめ'
        : elapsedDays <= 180
          ? 'まだ新しい'
          : elapsedDays <= 365
            ? '1年以内で参考対象'
            : '古いが定番型なら参考';

  const referenceValue =
    hasVeryLowViews && subscriberRatio !== null && subscriberRatio >= 1
      ? '中'
      : hasVeryLowViews
        ? '判断保留'
        : views !== null && views < 1000 && (subscriberRatio === null || subscriberRatio < 1)
          ? '低'
      : subscriberRatio === null && viewsPerDay === null
        ? '判断保留'
        : subscriberRatio !== null && subscriberRatio >= 3
          ? '高'
          : elapsedDays !== null && elapsedDays <= 90 && viewsPerDay !== null && viewsPerDay >= 500
            ? '高'
            : subscriberRatio !== null && subscriberRatio >= 1 && elapsedDays !== null && elapsedDays <= 365
              ? '中'
              : subscriberRatio !== null && subscriberRatio < 1
                ? '低'
                : '判断保留';

  const comments: string[] = [];
  if (isVerySmallChannel) {
    comments.push('超小規模チャンネルです。');
  }
  if (subscriberRatio !== null) {
    if (hasVeryLowViews && subscriberRatio >= 1) {
      comments.push(
        `登録者比${subscriberRatio.toFixed(1)}倍。${isVerySmallChannel ? '超小規模チャンネルとしては見られています。' : '登録者比は高いです。'}ただし再生数は${formatNumber(views)}回なので、数字だけで強いとは断定せず、サムネ文字と検索意図が合う場合に参考候補にしてください。`,
      );
    } else {
      comments.push(
        subscriberRatio >= 5
          ? `${isVerySmallChannel ? '超小規模だが' : ''}登録者比5倍以上。サムネ・タイトルが刺さっている可能性が高いです。`
          : `登録者比${subscriberRatio.toFixed(1)}倍。${subscriberRatio >= 1 ? `${isVerySmallChannel ? '超小規模だが登録者比は良いです。' : '小規模チャンネルにしては見られているため、候補に入れてよいです。'}` : '数字だけでは弱めなので、サムネ文字が良い場合のみ参考にしてください。'}`,
      );
    }
  }
  if (elapsedDays !== null && elapsedDays > 270) {
    comments.push('公開9か月以上前。直近トレンドというより、定番訴求として参考にしてください。');
  }
  if (views !== null && views < 1000 && !hasVeryLowViews) {
    comments.push('再生数が少ないため、数字だけでは判断しにくいです。サムネ文字が良い場合のみ参考にしてください。');
  }
  if (comments.length === 0) {
    comments.push('必要な数値がそろうほど判断しやすくなります。登録者数・再生回数・公開日を入力してください。');
  }

  return {
    elapsedDays,
    subscriberRatio,
    viewsPerDay,
    ratioLabel,
    recencyLabel,
    referenceValue,
    comment: comments.join(' '),
  };
}

function buildSearchPrompt(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const modeInstruction =
    caseInfo.productionMode === '未設定'
      ? `制作モード：
未設定です。
本番制作・応募用サンプル・参考チャンネル再現型のどれを前提にするかが未確定です。
検索ワードの方向性がズレる可能性があるため、まず制作モードを選ぶことを推奨します。`
      : caseInfo.productionMode === '応募用サンプル制作モード'
      ? `制作モード：
応募用サンプル制作モードです。
本番動画はまだ支給されていないため、参考チャンネルや仮の制作対象動画をもとに、応募用ポートフォリオ・サンプルに近い競合サムネを探すための検索ワードを考えてください。
案件文の情報はクライアント要望であり、実際に作るサムネの対象動画とは別物として扱ってください。`
      : caseInfo.productionMode === '参考チャンネル再現型モード'
        ? `制作モード：
参考チャンネル再現型モードです。
この場合、検索ワードで新しい参考動画を探すよりも、参考チャンネル内の伸びている動画・サムネ傾向を優先してください。
検索ワードは、参考チャンネル以外の同ジャンルサムネを補助的に確認する目的で考えてください。
案件文の情報はクライアント要望であり、実際に作るサムネの対象動画とは別物として扱ってください。

このモードでは、検索ワードは「参考動画を探すため」ではなく、「参考チャンネル以外の同ジャンルサムネを補助的に確認するため」に使います。
まず優先すべきなのは、参考チャンネル内の伸びている動画と、そのサムネの傾向分析です。`
        : `制作モード：
本番動画制作モードです。
クライアントから具体的な動画テーマ・タイトル・主訴求が支給されている前提で進めます。
動画テーマ・タイトル案・主訴求をもとに、YouTubeで競合サムネを探すための検索ワードを考えてください。`;
  const infoLines = [
    optionalPromptLine('制作モード', caseInfo.productionMode),
    optionalPromptLine('案件名', caseInfo.caseName),
    optionalPromptLine('動画テーマ', caseInfo.videoTheme),
    optionalPromptLine('シナリオ・本文', caseInfo.scenario),
    optionalPromptLine('タイトル案', caseInfo.titleIdeas),
    optionalPromptLine('サムネに入れたい文字', caseInfo.thumbnailText),
    optionalPromptLine('ターゲット', caseInfo.target),
    optionalPromptLine('クライアントの意向', caseInfo.clientIntent),
    optionalPromptLine('想定ターゲット', caseMemo.assumedTarget),
    optionalPromptLine('ターゲットの悩み', caseMemo.targetPain),
    optionalPromptLine('ターゲットの欲望', caseMemo.targetDesire),
    optionalPromptLine('動画の約束', caseMemo.videoPromise),
    optionalPromptLine('主訴求', caseMemo.mainAppeal),
    optionalPromptLine('副訴求', caseMemo.subAppeal),
    optionalPromptLine('避けるべき訴求', caseMemo.avoidAppeal),
  ].filter((line): line is string => line !== null);
  const sampleLines = [
    optionalPromptLine('仮の制作対象動画URL', caseMemo.sampleVideoUrl),
    optionalPromptLine('仮の制作対象タイトル', caseMemo.sampleVideoTitle),
    optionalPromptLine('参考チャンネルURL', caseMemo.sampleReferenceChannelUrl),
    optionalPromptLine('この動画を選んだ理由', caseMemo.sampleVideoSelectionReason),
    optionalPromptLine('参考にするサムネの特徴', caseMemo.sampleThumbnailFeatures),
  ].filter((line): line is string => line !== null);

  return `あなたはYouTubeサムネイル制作の競合調査に強いリサーチャーです。
以下の案件情報をもとに、YouTube検索で使う検索ワード候補を作ってください。

${modeInstruction}

${infoLines.length > 0 ? infoLines.join('\n') : '案件情報はまだ入力されていません。'}

仮の制作対象情報:
${sampleLines.length > 0 ? sampleLines.join('\n') : '未入力'}

以下の分類で、検索ワード候補を基本5個ずつ出してください。
1. ど真ん中ワード
2. 悩みワード
3. 欲望ワード
4. 手順ワード
5. 比較ワード
6. 競合調査に使う優先キーワード

各検索ワードには、必ず以下を付けてください。
- 狙い
- 見たいサムネ訴求
- 優先度A/B/C

出力形式は分類ごとの表にしてください。
表の列は「分類」「検索ワード」「狙い」「見たいサムネ訴求」「優先度」にしてください。

クライアントの意向を必ず反映してください。
また、今回の案件に合わない過剰な煽り、怪しい副業感、札束・高級車・過剰な成功演出・情報商材感が強い方向へ寄りすぎる検索ワードは避けてください。

最後に、上記の候補から「最初に検索すべき優先キーワード10個」を別表で出してください。
優先キーワード10個の表の列は「順位」「検索ワード」「選定理由」「見たいサムネ訴求」「優先度」にしてください。

入力されていない情報については、無理に前提を作りすぎないでください。入力済みの動画テーマ・タイトル案・サムネ文字・ターゲット・クライアント意向を優先して判断してください。

各ワードはYouTube検索にそのまま貼れる自然な日本語にしてください。`;
}

function buildTranscriptPrompt(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const hasTranscript = caseMemo.youtubeTranscript.trim().length > 0;
  const analysisVideoUrl = getAnalysisVideoUrl(caseInfo, caseMemo);
  const modeInstruction = hasTranscript
    ? `制作対象動画の文字起こし・台本が入力されています。
以下の内容を読み、動画内で実際に語られている内容、視聴者の悩み、解決策、強調ポイントをもとに、主訴求・副訴求・サムネ文字候補を洗い出してください。
動画内容とズレないサムネ訴求を優先してください。`
    : isSampleProductionMode(caseInfo.productionMode)
      ? `制作対象動画の文字起こし・台本は未入力です。
応募用サンプル制作または参考チャンネル再現型のため、台本全文がなくても不足扱いしすぎないでください。
仮の制作対象タイトル、仮の制作対象動画URL、参考チャンネルURL、この動画を選んだ理由、参考にするサムネの特徴、既存サムネから読み取れる訴求を優先して、仮説として主訴求・副訴求・サムネ文字候補を洗い出してください。
断定しすぎず、応募用サンプルとして使いやすい現実的な訴求にしてください。`
    : `制作対象動画の文字起こし・台本は未入力です。
以下の案件情報、動画テーマ、タイトル案、ターゲット、クライアント意向をもとに、仮説として主訴求・副訴求・サムネ文字候補を洗い出してください。
動画内容の詳細が不明なため、断定しすぎず、確認すべき点もあわせて出してください。`;
  const extraOutputItems = hasTranscript
    ? `## 動画内で実際に強い訴求
   - 動画内で繰り返し語られている内容
   - 視聴者が一番得られるメリット
   - サムネで押すべき一番強い入口`
    : '';

  return `あなたはYouTubeサムネイル制作のために、動画内容から訴求を整理する編集者です。
サムネ制作で本当に押すべき訴求を整理してください。

現在の前提:
${modeInstruction}

案件情報:
${promptLine('動画テーマ', caseInfo.videoTheme)}
${promptLine('タイトル案', caseInfo.titleIdeas)}
${promptLine('ターゲット', caseInfo.target)}
${promptLine('クライアントの意向', caseInfo.clientIntent)}
${promptLine('避けたい表現', caseInfo.avoidExpressions)}

制作対象URL:
${promptLine('本番制作対象動画URL', caseMemo.transcriptVideoUrl)}
${promptLine('仮の制作対象動画URL', caseMemo.sampleVideoUrl)}
${promptLine('今回分析に使う動画URL', analysisVideoUrl)}

仮の制作対象情報:
${promptLine('仮の制作対象タイトル', caseMemo.sampleVideoTitle)}
${promptLine('参考チャンネルURL', caseMemo.sampleReferenceChannelUrl)}
${promptLine('この動画を選んだ理由', caseMemo.sampleVideoSelectionReason)}
${promptLine('参考にするサムネの特徴', caseMemo.sampleThumbnailFeatures)}

制作対象動画の文字起こし・台本:
${caseMemo.youtubeTranscript.trim() || '未入力'}

出力形式:
以下の見出し名を必ずこのまま使ってください。
見出し名は変更しないでください。
各見出しの下に、箇条書きまたは短い文章で回答してください。
アプリで項目抽出するため、見出し名を省略・言い換えしないでください。

## 動画要約

## 想定ターゲット

## ターゲットの悩み

## ターゲットの欲望

## 動画の約束

## 主訴求候補

## 副訴求候補

## サムネ文字候補

## 避けた方がよい表現

## 怪しく見えない表現

## 競合サムネ分析に使うべき注目ポイント

## クライアントに確認したいこと
未確認の点があれば、以下のような観点で出してください。
- 動画内で一番強調している内容は何か
- 初心者向けなのか、経験者向けなのか
- サムネで避けたい表現はあるか
- 実績訴求、手順訴求、不安解消訴求のどれを優先したいか

${extraOutputItems}

主訴求候補と副訴求候補は、サムネイルで一瞬で伝わる短い言葉にしてください。
動画内容、タイトル案、ターゲット、クライアントの意向からズレないようにしてください。
怪しい副業感、過剰な煽り、札束・高級車・過剰な成功演出・情報商材感が強い表現は避けてください。`;
}

function extractAppealResultSections(text: string): { label: string; content: string }[] {
  const targets = [
    { label: '動画要約', patterns: ['動画の要約', '動画要約'] },
    { label: '想定ターゲット', patterns: ['想定ターゲット', 'ターゲット'] },
    { label: 'ターゲットの悩み', patterns: ['視聴者の悩み', 'ターゲットの悩み', '悩み'] },
    { label: 'ターゲットの欲望', patterns: ['ターゲットの欲望', '欲望'] },
    { label: '動画の約束', patterns: ['動画の約束'] },
    { label: '主訴求候補', patterns: ['主訴求'] },
    { label: '副訴求候補', patterns: ['副訴求'] },
    { label: 'サムネ文字候補', patterns: ['サムネ文字'] },
    { label: '避けた方がよい表現', patterns: ['避けた方がよい', '避けたい煽り', '避けたい表現'] },
    { label: '怪しく見えない表現', patterns: ['怪しく見えない'] },
    { label: '競合サムネ分析に使うべき注目ポイント', patterns: ['競合サムネ分析に使うべき注目ポイント', '競合分析の注目ポイント', '注目ポイント'] },
    { label: 'クライアントに確認したいこと', patterns: ['確認したいこと', 'クライアントに確認'] },
  ];
  const lines = text.split(/\r?\n/);
  const fixedHeadingMatches = [...text.matchAll(/^##\s*(.+?)\s*$/gm)];

  if (fixedHeadingMatches.length > 0) {
    return targets.map((target) => {
      const headingMatch = fixedHeadingMatches.find((match) => match[1].trim() === target.label);
      if (!headingMatch || headingMatch.index === undefined) {
        return { label: target.label, content: '未抽出' };
      }

      const contentStart = headingMatch.index + headingMatch[0].length;
      const nextHeading = fixedHeadingMatches.find(
        (match) => (match.index ?? 0) > (headingMatch.index ?? 0),
      );
      const contentEnd = nextHeading?.index ?? text.length;
      const content = text.slice(contentStart, contentEnd).trim();

      return {
        label: target.label,
        content: content || '未抽出',
      };
    });
  }

  return targets.map((target) => {
    const startIndex = lines.findIndex((line) =>
      target.patterns.some((pattern) => line.includes(pattern)),
    );
    if (startIndex === -1) {
      return { label: target.label, content: '未抽出' };
    }

    const collected = [lines[startIndex]];
    for (let index = startIndex + 1; index < lines.length; index += 1) {
      const line = lines[index];
      const isNextHeading = targets.some((other) =>
        other.patterns.some((pattern) => line.includes(pattern)),
      );
      if (isNextHeading) break;
      if (collected.length >= 8) break;
      collected.push(line);
    }

    return {
      label: target.label,
      content: collected.join('\n').trim() || '未抽出',
    };
  });
}

function buildIndividualThumbnailPrompt(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
  item: CompetitorThumbnail,
): string {
  const analysis = buildReferenceAnalysis(item);
  const subscriberRatioText =
    analysis.subscriberRatio === null ? '計算不可' : analysis.subscriberRatio.toFixed(2);
  const viewsPerDayText =
    analysis.viewsPerDay === null ? '計算不可' : formatNumber(analysis.viewsPerDay);

  return `あなたはYouTubeサムネイル制作に強い分析者です。
サムネ画像を見ながら分析してください。
ChatGPTに送る時は、サムネ画像も一緒に添付してください。画像URLだけでは画像を見られない場合があります。

案件情報:
${promptLine('動画テーマ', caseInfo.videoTheme)}
${promptLine('タイトル案', caseInfo.titleIdeas)}
${promptLine('本番の主訴求', caseMemo.mainAppeal)}
${promptLine('本番の副訴求', caseMemo.subAppeal)}
${promptLine('想定ターゲット', caseMemo.assumedTarget)}
${promptLine('ターゲットの悩み', caseMemo.targetPain)}
${promptLine('ターゲットの欲望', caseMemo.targetDesire)}
${promptLine('動画の約束', caseMemo.videoPromise)}
${promptLine('避けたい表現', caseInfo.avoidExpressions)}

競合サムネ情報:
${promptLine('動画タイトル', item.videoTitle)}
${promptLine('チャンネル名', item.channelName)}
${promptLine('再生回数', item.viewCount)}
${promptLine('登録者数', item.subscribers || '未取得')}
登録者比: ${subscriberRatioText}
1日あたり再生数: ${viewsPerDayText}
参考価値判定: ${analysis.referenceValue || '判断保留'}
${promptLine('公開日', item.publishedAt)}
${promptLine('検索ワード', item.searchWord)}
${promptLine('競合サムネ画像URL', item.highQualityThumbnailUrl)}
${promptLine('既存メモ', item.memo)}

客観点の付け方:
客観点 0〜100 は、サムネ単体の見た目だけでなく、再生回数・登録者数・登録者比・公開日から見た伸びも考慮して総合評価してください。

特に以下を見てください。
- 登録者比 = 再生回数 ÷ 登録者数
- 登録者比が高い動画は、チャンネル規模に対して外まで届いている可能性があるため加点してください。
- 登録者比が低い動画は、再生回数が多く見えてもチャンネル規模に対して伸びていない可能性があります。
- ただし、登録者比だけで判断しないでください。
- 案件との近さ、サムネ文字の分かりやすさ、視認性、怪しくなさ、安心感も含めて総合評価してください。
- 公開日が新しい動画は、登録者比が低くても伸び途中の可能性があるため、1日あたり再生数も見てください。
- 公開から時間が経っているのに登録者比が低い場合は、客観点を少し下げてください。

登録者比の目安:
- 5倍以上：かなり強い。外まで届いている可能性が高い
- 2〜5倍：強い
- 1〜2倍：良い。登録者規模以上に見られている
- 0.5〜1倍：普通〜やや良い
- 0.1〜0.5倍：弱め
- 0.1倍未満：あまり伸びていない可能性

客観点の配点イメージ:
- 案件との近さ：30点
- 再生回数・登録者比・公開日から見た伸び：25点
- サムネ文字の分かりやすさ：15点
- 視認性・構図の強さ：15点
- 怪しくなさ・安心感：15点

注意:
この配点は厳密な計算式ではなく、客観点を付ける時の判断目安として使ってください。

主訴求・副訴求の選び方:
- 主訴求は、そのサムネとタイトルを見た人がクリックする一番の理由です。
- 主訴求は必ず1つだけに絞ってください。
- 複数の候補を並べず、最終的に一番強い約束を1つだけ書いてください。
- 副訴求は、主訴求を補強する安心材料・具体性・新しさ・簡単さなどです。
- 副訴求は2〜4個まで出してOKです。
- サムネ画像だけでなく、動画タイトルも見て主訴求を判断してください。
- ただし、サムネに実際に書かれている文字は「サムネ文字」に分けてください。

判断順:
1. サムネで一番大きく書かれている文字は何か
2. タイトルで一番強く約束していることは何か
3. 視聴者がクリックする一番の理由は何か
4. 「誰が、何を得られるのか」で一文にできるか

出力ルール:
主訴求には、最終判断した1つだけを書いてください。

良い例:
## 主訴求
登録から初案件までの流れ

悪い例:
## 主訴求
* クラウドワークス初心者向けの始め方
* 登録から初案件までの流れ
* 画面を見ながら進められる初心者向けガイド

副訴求は複数OKです。

良い例:
## 副訴求
* 初心者向け
* 画面でわかる
* 完全ガイド
* 2026年最新

今回の案件に寄せる場合の例:
本番の主訴求が「初案件までの手順」の場合、競合サムネの主訴求は以下のように整理してください。
- サムネ文字が「クラウドワークスの始め方」
- タイトルが「登録〜初案件獲得まで」
この場合の主訴求は、「登録から初案件までの流れ」または「初案件までの手順」のように1つへ絞ってください。

以下の固定見出しで回答してください。見出し名は変更しないでください。

## サムネ文字

## 主訴求

## 副訴求

## サムネの型

## 文字・配色・装飾
この項目では、サムネ内の文字色・フチ・影・背景色・強調色・視認性について分析してください。
特に以下を見てください。
- メイン文字の色
- サブ文字の色
- 文字のフチ色
- 文字の影・光彩・立体感
- 背景色
- 強調色
- サービスカラーが使われているか
- スマホ表示で読みやすい配色か
- 怪しく見える配色か
- 初心者に安心感を与える配色か
- 本番サムネで真似してよい色使い
- 本番サムネで避けた方がよい色使い

## クリックされそうな理由

## 怪しく見える要素

## 怪しく見えない要素

## 本番サムネに真似してよい要素

## そのまま真似しない方がよい要素

## 本番訴求との相性

## 評価点
* 客観点 0〜100：
* 自分の直感 1〜5：
* 案件適性 1〜5：
* 再現練習価値 1〜5：
* AIっぽさの少なさ 1〜5：
* 型の強さ 1〜5：
* 分析に使う推奨：使う / 保留 / 使わない

## メモ用まとめ`;
}

function getCandidateViewsPerDay(candidate: N8nYouTubeCandidate): number | null {
  const publishedDate = parsePublishedDate(candidate.publishedAt);
  const searchedDate = parsePublishedDate(candidate.searchedAt) ?? new Date();
  if (!publishedDate) return null;
  const elapsedDays = Math.max(
    1,
    Math.floor((searchedDate.getTime() - publishedDate.getTime()) / 86400000),
  );
  return candidate.viewCount / elapsedDays;
}

function formatCandidateRatio(candidate: N8nYouTubeCandidate): string {
  if (typeof candidate.viewSubscriberRatio === 'number') {
    return candidate.viewSubscriberRatio.toFixed(2);
  }
  if (candidate.subscriberCount) {
    return (candidate.viewCount / candidate.subscriberCount).toFixed(2);
  }
  return '未取得';
}

function buildBulkCandidateReviewPrompt(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
  candidates: NumberedN8nCandidate[],
): string {
  const candidateBlocks = candidates
    .map(({ candidate, displayNumber }) => {
      const viewsPerDay = getCandidateViewsPerDay(candidate);
      return `候補 #${displayNumber}
一次判定: ${candidate.quickJudge || '未選択'}
一言メモ: ${candidate.quickMemo || '未入力'}
動画タイトル: ${candidate.title || '未入力'}
チャンネル名: ${candidate.channelTitle || '未入力'}
公開日: ${formatDateOnly(candidate.publishedAt) || candidate.publishedAt || '未取得'}
再生回数: ${formatCandidateNumber(candidate.viewCount)}
いいね数: ${formatCandidateNumber(candidate.likeCount)}
コメント数: ${formatCandidateNumber(candidate.commentCount)}
動画時間: ${formatDuration(candidate.duration, candidate.durationSec)}
検索ワード: ${candidate.query || '未入力'}
検索順位: ${candidate.searchRank ? `${candidate.searchRank}位` : '未取得'}
登録者数: ${candidate.subscriberCount === undefined || candidate.subscriberCount === null ? '未取得' : formatNumber(candidate.subscriberCount)}
登録者比: ${formatCandidateRatio(candidate)}
1日あたり再生数: ${viewsPerDay === null ? '未取得' : formatNumber(viewsPerDay)}
サムネ画像URL: ${candidate.thumbnail || '未取得'}
動画URL: ${candidate.videoUrl || '未取得'}`;
    })
    .join('\n\n');
  const candidateRejudgeTemplate = candidates
    .map(
      ({ candidate, displayNumber }) => `### 候補 #${displayNumber}：${candidate.title || '動画タイトル未取得'}
再判定：A / B / C
理由：
個別分析に進めるべきか：`,
    )
    .join('\n\n');

  return `あなたはYouTubeサムネイル制作に強い分析者です。
これから、候補一覧でA/B判定したサムネをまとめて再判定します。

候補一覧画面のスクショも一緒に添付します。
サムネ画像はスクショ内の候補番号と照合して見てください。
画像URLだけでは画像を見られない場合があるため、スクショを優先して判断してください。
候補番号はスクショ内の位置確認用です。
後からアプリ上の表示順やフィルターが変わる可能性があるため、回答では必ず候補番号と動画タイトルをセットで書いてください。
判定後にアプリへ反映する時は、動画タイトルを照合して判断します。

目的は、個別サムネ分析に進めるべき候補を選ぶことです。
全部を褒める必要はありません。
今回の本番サムネに使えそうなものだけをA、部分的に参考になるものをB、見送るものをCにしてください。

案件情報:
${promptLine('動画テーマ', caseInfo.videoTheme)}
${promptLine('タイトル案', caseInfo.titleIdeas)}
${promptLine('本番の主訴求', caseMemo.mainAppeal)}
${promptLine('本番の副訴求', caseMemo.subAppeal)}
${promptLine('想定ターゲット', caseMemo.assumedTarget)}
${promptLine('ターゲットの悩み', caseMemo.targetPain)}
${promptLine('ターゲットの欲望', caseMemo.targetDesire)}
${promptLine('避けたい表現', caseInfo.avoidExpressions)}

候補情報:
${candidateBlocks}

判定してほしいこと:
- 深掘り優先度
- 再判定：A / B / C
- 本番訴求との近さ
- 怪しくないか
- 文字の読みやすさ
- 型として参考になるか
- 数字面の参考価値
- 個別分析に進めるべき理由
- 見送るべき理由

以下の固定見出しで回答してください。見出し名は変更しないでください。

## 総合結論

## 深掘り優先ランキング
1位：候補 #番号：動画タイトル
理由：

2位：候補 #番号：動画タイトル
理由：

## 候補別再判定

${candidateRejudgeTemplate}

具体例:
### 候補 #1：【画面で全部見せます】2026年最新・初心者向け完全ガイド｜クラウドワークス登録〜初案件獲得まで
再判定：A
理由：
本番の「初案件までの手順」と近く、初心者向け・画面で分かる訴求が強いため。
個別分析に進めるべきか：進める

## 個別分析に進める候補
- 候補 #番号：動画タイトル

## 保留でよい候補
- 候補 #番号：動画タイトル

## 見送る候補
- 候補 #番号：動画タイトル

## 本番サムネに活かせそうな共通要素

## 注意した方がよい共通要素`;
}

function normalizeSectionHeading(value: string): string {
  return value.replace(/[：:]\s*$/, '').trim();
}

function extractFixedSection(text: string, heading: string): string {
  const matches = [...text.matchAll(/^#{2,6}\s*(.+?)\s*$/gm)];
  const match = matches.find((item) => normalizeSectionHeading(item[1]) === heading);
  if (!match || match.index === undefined) return '';
  const start = match.index + match[0].length;
  const next = matches.find((item) => (item.index ?? 0) > (match.index ?? 0));
  return text.slice(start, next?.index ?? text.length).trim();
}

function extractFixedSectionAny(text: string, headings: string[]): string {
  for (const heading of headings) {
    const content = extractFixedSection(text, heading);
    if (content) return content;
  }
  return '';
}

function parseFirstNumber(value: string): number | null {
  const valueArea = value.includes('：') || value.includes(':')
    ? value.split(/[：:]/).slice(1).join(':')
    : value;
  const match = valueArea.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function findEvaluationLine(evaluation: string, label: string): string {
  return (
    evaluation
      .split(/\r?\n/)
      .map((item) => item.replace(/^[*・\-\s]+/, '').trim())
      .find((item) => item.includes(label)) ?? ''
  );
}

function extractIndividualAnalysis(text: string) {
  const evaluation = extractFixedSection(text, '評価点');
  const thumbnailTypeSection = extractFixedSection(text, 'サムネの型');
  const thumbnailTypeDetail = extractThumbnailTypeName(thumbnailTypeSection);
  const getEvaluationNumber = (label: string) => {
    const line = findEvaluationLine(evaluation, label);
    return parseFirstNumber(line);
  };
  const recommendedLine = findEvaluationLine(evaluation, '分析に使う推奨');
  const recommendedValue = recommendedLine.includes('：') || recommendedLine.includes(':')
    ? recommendedLine.split(/[：:]/).slice(1).join(':')
    : recommendedLine.replace('分析に使う推奨', '');
  const adoptionStatus: AdoptionStatus | '' = recommendedValue.includes('使わない')
    ? 'なし'
    : recommendedValue.includes('使う')
    ? 'あり'
      : recommendedValue.includes('保留')
        ? '保留'
        : '';

  return {
    thumbnailText: extractFixedSection(text, 'サムネ文字'),
    mainAppeal: pickFirstContentLine(extractFixedSection(text, '主訴求')),
    subAppeal: extractFixedSection(text, '副訴求'),
    thumbnailType: thumbnailTypeDetail,
    thumbnailTypeDetail,
    textColorDecoration: extractFixedSection(text, '文字・配色・装飾'),
    clickReason: extractFixedSectionAny(text, [
      'クリックされそうな理由',
      'クリックされる理由',
      'クリック理由',
    ]),
    suspiciousElements: extractFixedSectionAny(text, ['怪しく見える要素', '怪しい要素']),
    nonSuspiciousElements: extractFixedSectionAny(text, [
      '怪しく見えない要素',
      '安心できる要素',
      '怪しくない要素',
    ]),
    imitateGoodPoints: extractFixedSection(text, '本番サムネに真似してよい要素'),
    imitateBadPoints: extractFixedSection(text, 'そのまま真似しない方がよい要素'),
    appealCompatibility: extractFixedSectionAny(text, [
      '本番訴求との相性',
      '本番サムネとの相性',
      '案件との相性',
    ]),
    memo: extractFixedSection(text, 'メモ用まとめ'),
    objectiveScore: getEvaluationNumber('客観点'),
    intuition: getEvaluationNumber('自分の直感'),
    caseFit: getEvaluationNumber('案件適性'),
    practiceValue: getEvaluationNumber('再現練習価値'),
    lowAiLook: getEvaluationNumber('AIっぽさの少なさ'),
    patternStrength: getEvaluationNumber('型の強さ'),
    adoptionStatus,
  };
}

function summarizeCompetitor(item: CompetitorThumbnail): string {
  const analysis = buildReferenceAnalysis(item);
  const thumbnailTypeText =
    item.thumbnailTypeDetail.trim() || (item.thumbnailType === 'その他' ? '' : item.thumbnailType);
  return `競合サムネ:
* 一次判定:
${item.quickJudge || '未入力'}
* 一言メモ:
${item.quickMemo || '未入力'}
* タイトル:
${item.videoTitle || '未入力'}
* チャンネル名:
${item.channelName || '未入力'}
* 再生回数:
${item.viewCount || '未入力'}
* 登録者数:
${item.subscribers || '未入力'}
* 登録者比:
${analysis.subscriberRatio === null ? '計算不可' : analysis.subscriberRatio.toFixed(2)}
* 公開日:
${item.publishedAt || '未入力'}
* 検索ワード:
${item.searchWord || '未入力'}
* 参考価値:
${analysis.referenceValue}（${analysis.comment}）
* サムネURL:
${item.highQualityThumbnailUrl || '未入力'}
* サムネ文字:
${item.thumbnailText || '未入力'}
* サムネの型:
${thumbnailTypeText || '未入力'}
* 主訴求:
${item.mainAppeal || '未入力'}
* 副訴求:
${item.subAppeal || '未入力'}
* 文字・配色・装飾:
${item.textColorDecoration || '未入力'}
* クリックされそうな理由:
${item.clickReason || '未入力'}
* 怪しく見える要素:
${item.suspiciousElements || '未入力'}
* 怪しく見えない要素:
${item.nonSuspiciousElements || '未入力'}
* 真似してよい要素:
${item.imitateGoodPoints || '未入力'}
* 真似しない方がよい要素:
${item.imitateBadPoints || '未入力'}
* 本番訴求との相性:
${item.appealCompatibility || '未入力'}
* 評価点:
客観点 ${item.objectiveScore} / 自分の直感 ${item.intuition} / 案件適性 ${item.caseFit} / 再現練習価値 ${item.practiceValue} / AIっぽさの少なさ ${item.lowAiLook} / 型の強さ ${item.patternStrength}
* 自分のメモ:
${item.memo || '未入力'}`;
}

function isUnsetPromptValue(value: string): boolean {
  const normalized = value.replace(/[。.\s]/g, '');
  if (!normalized) return true;
  if (/^(未確定|未入力|不明|未定)$/.test(normalized)) return true;
  if (/^(未確定|未入力|不明|未定)(参考チャンネルの伸びている動画から仮設定|動画ごとの内容に合わせて設定|動画ごとに変わる)/.test(normalized)) {
    return true;
  }
  return /^(未確定|未入力|不明|未定)/.test(normalized) && /仮設定|動画ごと|内容に合わせて設定/.test(normalized);
}

function hasTitleIdeas(caseInfo: CaseInfo): boolean {
  return !isUnsetPromptValue(caseInfo.titleIdeas);
}

function buildTitleModeDisplayText(caseInfo: CaseInfo): string {
  return hasTitleIdeas(caseInfo)
    ? 'タイトル連動モード：タイトル案とサムネ文字の役割分担を意識します'
    : '訴求仮説モード：サムネ単体で伝わる訴求を優先します';
}

function buildTitleHandlingForAnalysis(caseInfo: CaseInfo): string {
  return hasTitleIdeas(caseInfo)
    ? `## タイトル案の扱い
タイトル案が入力されています。
サムネはタイトルとセットで見られるため、タイトル案とサムネ文字の役割分担を考えてください。
タイトルとズレない訴求を優先し、タイトルで説明している内容をサムネで長く重複させすぎないでください。
サムネでは、一瞬でクリック理由が伝わる入口の言葉を優先してください。`
    : `## タイトル案の扱い
タイトル案は未入力です。
タイトルが未確定なので、サムネ単体で動画内容・ターゲット・見るメリットが伝わる訴求を優先してください。
動画テーマ・本番主訴求・本番副訴求・ターゲット情報から、仮説として使えるサムネ文字案を出してください。
後からタイトルが変わっても使いやすいように、断定しすぎない汎用的な訴求も検討してください。`;
}

function buildTitleHandlingForImagePrompt(caseInfo: CaseInfo): string {
  return hasTitleIdeas(caseInfo)
    ? `タイトル案の扱い：
タイトル案が入力されています。
サムネはタイトルとセットで見られるため、タイトル内容とズレないようにしてください。
タイトルで説明している内容をサムネで長く重複させすぎず、サムネでは一瞬で刺さる入口を作ってください。`
    : `タイトル案の扱い：
タイトル案はまだ確定していません。
参考チャンネルの伸びている動画、ステップ5の個別サムネ分析結果、ステップ7のまとめ分析結果から、今回のジャンルに合う仮のサムネ文字・訴求を設定してください。`;
}

function buildTitleHandlingForDirectPrompt(caseInfo: CaseInfo): string {
  return hasTitleIdeas(caseInfo)
    ? `タイトル案の扱い：
タイトル案が入力されています。
サムネはタイトルとセットで見られるため、タイトルとズレない訴求にする。
タイトルで説明している内容をサムネで長く重複させすぎず、サムネでは一瞬で内容と魅力が伝わる入口を作る。`
    : `タイトル案の扱い：
タイトル案はまだ確定していません。
参考チャンネルの伸びている動画、ステップ5の個別サムネ分析結果、ステップ7のまとめ分析結果から、今回のジャンルに合う仮のサムネ文字・訴求を設定する。`;
}

function buildProductionModeInstruction(caseInfo: CaseInfo): string {
  if (caseInfo.productionMode === '未設定') {
    return `制作モード：
未設定です。
本番制作・応募用サンプル・参考チャンネル再現型のどれを前提にするかがまだ選ばれていません。
画像生成プロンプトの方向性がズレる可能性があるため、先に制作モードを選ぶことを推奨します。`;
  }
  if (caseInfo.productionMode === '応募用サンプル制作モード') {
    return `制作モード：
応募用サンプル制作モードです。
これは本番案件の納品物ではなく、応募時に見せるポートフォリオ用サンプルです。
本番動画はまだ支給されていないため、仮の制作対象動画・参考チャンネル・参考サムネの特徴をもとに作ってください。
参考チャンネルの雰囲気に寄せつつ、既存サムネの丸パクリにならないようにしてください。
制作力・再現力・文字の見やすさが伝わるサンプルを目指してください。`;
  }
  if (caseInfo.productionMode === '参考チャンネル再現型モード') {
    return `制作モード：
参考チャンネル再現型モードです。
案件文のクライアント要望と、仮の制作対象動画を分けて考えてください。
このモードでは、参考チャンネルのサムネ傾向、文字の強さ、構図、配色、情報整理の方向性を参考にします。
ただし、参考チャンネルの既存サムネをそのままコピーせず、同ジャンル感のある別案として作ってください。
参考チャンネル風に見えるが、文言・配置・素材が丸パクリに見えないサンプルを目指してください。`;
  }
  return `制作モード：
本番動画制作モードです。
クライアントから支給された動画テーマ・タイトル案・主訴求をもとに、本番サムネとして使える案を作ってください。
案件文の情報、動画内容、ターゲット、主訴求・副訴求を優先してください。`;
}

function buildSampleTargetPromptBlock(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  return `仮の制作対象情報:
${promptLine('本番制作対象動画URL', caseMemo.transcriptVideoUrl)}
${promptLine('仮の制作対象動画URL', caseMemo.sampleVideoUrl)}
${promptLine('今回分析に使う動画URL', getAnalysisVideoUrl(caseInfo, caseMemo))}
${promptLine('仮の制作対象タイトル', caseMemo.sampleVideoTitle)}
${promptLine('参考チャンネルURL', caseMemo.sampleReferenceChannelUrl)}
${promptLine('この動画を選んだ理由', caseMemo.sampleVideoSelectionReason)}
${promptLine('参考にするサムネの特徴', caseMemo.sampleThumbnailFeatures)}`;
}

function imagePromptLine(label: string, value: string, fallback: string): string {
  const cleanedValue = cleanPromptCopy(value);
  return `${label}: ${cleanedValue || fallback}`;
}

function buildSampleTargetImagePromptBlock(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  return `仮の制作対象情報:
${imagePromptLine('本番制作対象動画URL', caseMemo.transcriptVideoUrl, '支給なし。参考チャンネル分析を優先する')}
${imagePromptLine('仮の制作対象動画URL', caseMemo.sampleVideoUrl, '参考チャンネル内の仮対象動画を想定する')}
${imagePromptLine('今回分析に使う動画URL', getAnalysisVideoUrl(caseInfo, caseMemo), 'ステップ5・7の分析結果を優先する')}
${imagePromptLine('仮の制作対象タイトル', caseMemo.sampleVideoTitle, '参考チャンネルと今回ジャンルに合う仮タイトルを想定する')}
${imagePromptLine('参考チャンネルURL', caseMemo.sampleReferenceChannelUrl, '案件情報の参考チャンネルを想定する')}
${imagePromptLine('この動画を選んだ理由', caseMemo.sampleVideoSelectionReason, '参考チャンネルの傾向把握に使う')}
${imagePromptLine('参考にするサムネの特徴', caseMemo.sampleThumbnailFeatures, 'ステップ5・7の分析結果を優先する')}`;
}

function buildSampleProductionNotice(caseInfo: CaseInfo): string {
  return caseInfo.productionMode === '応募用サンプル制作モード' ||
    caseInfo.productionMode === '参考チャンネル再現型モード'
    ? `これは本番納品物ではなく、応募用サンプルまたは参考チャンネル再現型の仮制作です。
参考チャンネルの雰囲気に寄せつつ、丸パクリにならない別案として作ってください。`
    : '';
}

function buildSampleModeInformationPriority(caseInfo: CaseInfo): string {
  return isSampleProductionMode(caseInfo.productionMode)
    ? `情報の優先順位：
1. ステップ7のまとめ分析
2. ステップ5の個別サムネ分析結果
3. 今回の案件ジャンル・ターゲット
4. ステップ2の仮制作対象メモ
5. ステップ1の案件前提

注意：
過去案件の固定文言より、必ず今回の案件ジャンルとステップ5・7の分析結果を優先してください。
ステップ2の仮制作対象タイトルやサムネ特徴が空欄でも、ステップ5・7の分析結果がある場合はそちらを優先してください。`
    : '';
}

function buildProductionModeCheckInstruction(caseInfo: CaseInfo): string {
  if (caseInfo.productionMode === '未設定') {
    return `制作モード：
未設定です。
本番制作・応募用サンプル・参考チャンネル再現型のどれとして評価するかが未確定です。
評価基準がズレる可能性があるため、先に制作モードを選ぶことを推奨します。`;
  }
  if (caseInfo.productionMode === '応募用サンプル制作モード') {
    return `制作モード：
応募用サンプル制作モードです。
この画像は本番納品物ではなく、応募時に見せるポートフォリオ用サンプルです。
クライアントに「この人なら参考チャンネル風のサムネを作れそう」と伝わるかを重視して評価してください。
既存サムネの丸パクリに見えないか、制作力・再現力・文字の見やすさが伝わるかも確認してください。`;
  }
  if (caseInfo.productionMode === '参考チャンネル再現型モード') {
    return `制作モード：
参考チャンネル再現型モードです。
この画像は、参考チャンネルの雰囲気・構図・文字の強さ・配色・情報整理に寄せた仮制作です。
参考元と同じ配置かどうかではなく、参考元の「文字の強さ」「視認性」「ジャンル感」「訴求の分かりやすさ」「専門家感」を再現できているかを確認してください。
参考元と同じ文言、同じ人物配置、同じ色、同じアイコン、同じ背景に寄りすぎている場合は丸パクリリスクとして指摘してください。`;
  }
  return `制作モード：
本番動画制作モードです。
この画像は、クライアントへ提出する本番サムネ候補としてチェックしてください。
動画テーマ・タイトル案・主訴求・ターゲットに合っているかを優先して評価してください。`;
}

function buildSampleModeCheckItems(caseInfo: CaseInfo): string {
  return caseInfo.productionMode === '応募用サンプル制作モード' ||
    caseInfo.productionMode === '参考チャンネル再現型モード'
    ? `13. 応募用サンプルとして見せられる品質か
14. 参考チャンネルの雰囲気に寄っているか
15. ただし丸パクリに見えないか
16. 制作力・再現力が伝わるか
17. クライアントが求めている「参考チャンネル程度のサムネを作れる人」に見えるか`
    : '';
}

function buildTitleHandlingForImageCheck(caseInfo: CaseInfo): string {
  return hasTitleIdeas(caseInfo)
    ? `タイトル案が入力されています。
画像の文字・構図・訴求が、タイトル案とズレていないか確認してください。
タイトルとサムネで同じことを長く重複させすぎていないかも確認してください。`
    : `タイトル案は未入力です。
画像単体で、動画テーマ・ターゲット・主訴求が伝わるか確認してください。
タイトルが後から変わっても使いやすい汎用性があるかも確認してください。`;
}

function buildAnalysisPrompt(caseInfo: CaseInfo, caseMemo: CaseMemo, adopted: CompetitorThumbnail[]): string {
  return `あなたはYouTubeサムネイルの分析と制作指示に強いアートディレクターです。
以下の案件情報と採用候補サムネを分析し、新規サムネ制作に活かせる要点を整理してください。

${promptLine('動画テーマ', caseInfo.videoTheme)}
${promptLine('タイトル案', caseInfo.titleIdeas)}
${promptLine('ターゲット', caseInfo.target || caseMemo.assumedTarget)}
${promptLine('クライアントの意向', caseInfo.clientIntent)}
${promptLine('避けたい表現', caseInfo.avoidExpressions)}
${promptLine('主訴求', caseMemo.mainAppeal)}
${promptLine('副訴求', caseMemo.subAppeal)}

${buildTitleHandlingForAnalysis(caseInfo)}

制作対象動画の訴求整理結果:
${caseMemo.appealAnalysisResult.trim() || '未入力'}

採用候補サムネ:
${adopted.length > 0 ? adopted.map(summarizeCompetitor).join('\n\n') : '採用候補「あり」のサムネが未登録です。'}

各競合サムネに含まれる「自分のメモ」は、ユーザーがそのサムネを参考にしたい理由です。
動画データだけでなく、このメモも重要情報として重視し、クリックされる理由・真似すべき要素・避けるべき要素を分析してください。
ユーザーのメモから、なぜそのサムネを参考にしたいと感じたのかを読み取ってください。
メモにある直感を、デザイン要素・訴求・文字・構図・ターゲット心理に分解してください。
動画データ上は弱くても、メモ上で参考価値があるものは「参考にする理由」を整理してください。
個別サムネ分析結果に含まれる「クリックされそうな理由」「怪しく見える要素」「怪しく見えない要素」「本番訴求との相性」「真似してよい要素」「真似しない方がよい要素」を必ず分析に反映してください。
サムネの「文字・配色・装飾」項目は、固定見出し「文字・配色・装飾の方向性」に必ず反映してください。
サムネの文字・配色・文字装飾について分析結果やメモに記載がある場合は、必ず拾ってください。例：黄色文字＋黒フチ、白文字＋黒影、赤文字で強調、背景が暗い、実写人物＋PC画面、サービス画面中心、柔らかいピンク系など。
怪しく見える要素、本番で避けたい要素、真似しない方がよい要素は、制作時にそのまま真似しない注意点として整理してください。

採用候補サムネが複数ある場合は、点数だけで1つを選ばず、各サムネを役割分担して整理してください。
具体的には、以下の観点で判断してください。
- メイン構図として使う候補
- 文字訴求として使う候補
- 配色・文字装飾として使う候補
- 安心感・怪しくなさの参考にする候補
- 真似しない注意点として見る候補

評価点が高い候補を優先しつつ、以下も含めて総合判断してください。
- 本番訴求との相性
- クリックされそうな理由
- 怪しく見える要素
- 怪しく見えない要素
- 真似してよい要素
- 真似しない方がよい要素
- サムネ文字の分かりやすさ
- 配色・文字装飾の強さ
- 初心者に安心感を与えるか

特に本番サムネでは、競合サムネを丸ごと1枚真似するのではなく、
- 構図はA案
- 文字訴求はB案
- 配色や装飾はC案
- 避ける表現はD案
のように、使える要素を分解して組み合わせてください。

また、採用候補ごとに「何の参考にするか」を明確にしてください。
例：
- 1枚目：人物＋PC画面＋サービス名の構図参考
- 2枚目：サービス名を一瞬で認識させる文字配置参考
- 3枚目：「初案件」を大きく見せる訴求参考

最終的な制作方針では、サムネに入れる文字案を2〜3パターン出してください。
文字案は、以下のように役割を分けてください。
- 安心感重視
- クリック感重視
- バランス型

それぞれの文字案について、以下も短く添えてください。
- 大きく見せるメイン文字
- 小さく添えるサブ文字
- その文字案がターゲットに刺さる理由
- 怪しく見えないための注意点

例：
安心感重視：
メイン文字：初案件までの手順
サブ文字：初心者でも安心
理由：初心者が知りたい流れをそのまま伝えられ、煽り感が少ないため。

クリック感重視：
メイン文字：最初の1件はこう取る
サブ文字：クラウドワークス初心者向け
理由：「最初の1件」という具体的なゴールがあり、検索者の不安に刺さりやすいため。

バランス型：
メイン文字：初案件ロードマップ
サブ文字：登録後にやること
理由：ロードマップ感と初心者向けの安心感を両立できるため。

ただし、以下のような怪しく見える表現は使わないでください。
- 誰でも簡単
- 絶対稼げる
- 月収〇万円確定
- 初心者でも爆速で稼ぐ
- 楽して副収入
- これだけで人生逆転
- スマホ1台で簡単
- 放置で稼げる
- 失敗しない唯一の方法
- 知らないと損
- 副業で人生逆転
- たった〇日で稼げる

競合サムネの文字をそのまま真似するのではなく、本番動画の主訴求・副訴求・クライアント意向に合わせて、安全で現実的な表現に置き換えてください。
文字案2〜3パターンは、固定見出し「本番サムネ制作方針まとめ」の中に含めてください。

以下の固定見出しで回答してください。見出し名は変更しないでください。

## 採用候補サムネの共通点

## クリックされる理由の共通点

## 本番で真似してよい要素

## 本番で真似しない方がよい要素

## 文字・配色・装飾の方向性

## 構図の方向性

## 初心者に安心感を出すための工夫

## 情報商材っぽく見せない注意点

## Photoshopで再現する場合の手順

## 本番サムネ制作方針まとめ`;
}

function buildImagePrompt(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
  adopted: CompetitorThumbnail[],
): string {
  return `YouTubeサムネイル制作のための画像生成プロンプトを作ってください。

案件情報:
${imagePromptLine('動画テーマ', caseInfo.videoTheme, '今回の案件ジャンルと参考チャンネル分析から設定する')}
${imagePromptLine('タイトル案', caseInfo.titleIdeas, '参考チャンネル・ステップ5・ステップ7から仮訴求を設定する')}
${imagePromptLine('サムネに入れたい文字', caseInfo.thumbnailText, extractRecommendedMainText(caseInfo, caseMemo))}
${imagePromptLine('ターゲット', caseInfo.target || caseMemo.assumedTarget, isHousingGenre(caseInfo, caseMemo) ? '住宅購入・家づくり・間取りで失敗したくない視聴者' : '今回の動画テーマに関心がある視聴者')}
${imagePromptLine('クライアントの意向', caseInfo.clientIntent, '参考チャンネルの雰囲気に寄せつつ、今回ジャンルに合う別案として作る')}
${imagePromptLine('避けたい表現', caseInfo.avoidExpressions, '過剰な煽り、ジャンル違いのモチーフ、丸パクリに見える表現')}
${imagePromptLine('主訴求', caseMemo.mainAppeal, extractRecommendedMainText(caseInfo, caseMemo))}
${imagePromptLine('副訴求', caseMemo.subAppeal, extractRecommendedSubText(caseInfo, caseMemo))}

${buildTitleHandlingForImagePrompt(caseInfo)}

${buildProductionModeInstruction(caseInfo)}

${buildSampleTargetImagePromptBlock(caseInfo, caseMemo)}

${buildSampleModeInformationPriority(caseInfo)}

制作対象動画の訴求整理結果:
${cleanPromptCopy(caseMemo.appealAnalysisResult) || 'ステップ5・ステップ7の分析結果から、今回ジャンルに合う訴求へ整理する'}

参考にする採用候補サムネ:
${adopted.length > 0 ? adopted.map(summarizeCompetitor).join('\n\n') : '採用候補「あり」のサムネが未登録です。'}

参考サムネ分析結果:
${cleanPromptCopy(caseMemo.referenceThumbnailAnalysisResult) || '参考チャンネルの傾向と今回ジャンルに合う構図・文字・モチーフを優先する'}

上記の参考サムネ分析結果を最優先で反映してください。
特に以下を画像生成プロンプトに必ず落とし込んでください。
- 本番サムネ制作方針まとめ
- 推奨されたサムネ文字案
- 構図の方向性
- 文字・配色・装飾の方向性
- 本番で真似してよい要素
- 本番で真似しない方がよい要素
- 情報商材っぽく見せない注意点

ステップ7の参考サムネ分析結果で推奨された文字案がある場合は、その文字案を優先してください。
ただし、ユーザーが「サムネに入れたい文字」を明確に指定している場合は、その文字を優先してください。
メイン文字とサブ文字がある場合は、画像生成プロンプトでも必ず分けてください。

上記の「自分のメモ」は、参考にしたい点・直感的に良いと感じた点です。
画像生成プロンプトには、動画データだけでなく、自分のメモに書かれた参考理由を必ず反映してください。
メモにある良さを、構図・配色・文字の強さ・感情訴求・ターゲット心理として翻訳してください。

必ず守る考え方:
- 既存サムネイルの完全コピーではなく、構図・配色・訴求の考え方のみを参考にする
- AI生成特有のギラつき、不自然な人物表情、過剰な装飾、安っぽい量産感を避ける
- 人が戦略的に制作したような、自然で実務的なYouTubeサムネイルにする
- 文字はスマホでも読みやすく、大きく太くする
- 今回の案件ジャンルと関係ない成功演出、金額訴求、過剰な煽り、怪しい情報商材風の演出は避ける
- 住宅・不動産・間取り系では、断定しすぎる不安煽りや特定企業を悪く見せる表現を避け、判断基準・比較ポイント・注意点として見せる
- 住宅系では、札束・高級車・報酬画面・案件獲得風の表現ではなく、間取り図、住宅写真、設計図、比較表、チェックリストなどを優先する
- 動画内容、タイトル、クライアントの意向とズレないようにする

画像生成後、文字の正確さ・余白・フチ・影などはPhotoshopで微調整する前提で、構図・人物・背景・配色・雰囲気が分かる画像生成プロンプトを作ってください。

出力してほしいもの:
1. ChatGPT画像生成用プロンプト
2. 入れない方がよい要素

ChatGPT画像生成用プロンプトでは、以下を明確に分けて書いてください。
- 画面構図
- 人物の有無と表情
- 背景
- メイン文字
- サブ文字
- 配色
- 文字装飾
- 入れてよいモチーフ
- 避けるモチーフ`;
}

function compactPromptInstruction(value: string, fallback: string, maxLength = 140): string {
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*・\d.\s]+/, '').trim())
    .filter(Boolean)
    .filter((line) => !/^\|/.test(line))
    .filter((line) => !/^#+\s/.test(line))
    .filter((line) => !/^[123４５一二三]枚目/.test(line))
    .filter((line) => !line.includes('候補 #'))
    .filter((line) => !line.startsWith('理由'));

  const compacted = lines.join('。').replace(/。+/g, '。').trim();
  if (!compacted) return fallback;
  return compacted.length > maxLength ? `${compacted.slice(0, maxLength)}。` : compacted;
}

function sanitizeElementBreakdownText(value: string): string {
  return value
    .replace(/\*\*/g, '')
    .replace(/__+/g, '')
    .replace(/#+\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildElementDirectionSummary(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
  hasCheckResult: boolean,
): string {
  if (isHousingGenre(caseInfo, caseMemo)) {
    return `方向性：
失敗回避 × 専門家解説 × 大文字インパクト × 住宅ジャンル感。

参考サムネの「大きな文字」「黄色強調」「専門家感」「失敗回避の訴求」は活かしつつ、文言・配置・人物ポーズ・素材は丸パクリにならないようにズラす。

${hasCheckResult
  ? '生成画像の構図や雰囲気は素材として活かし、Photoshopで文字・比較表・図解・人物補正・背景整理を行って、応募用サンプルとして見せられる品質に仕上げる。'
  : '生成画像チェック結果が未入力のため、ステップ7・8の方針をもとに、Photoshopで文字・図解・人物・背景を整える前提の仮方針として整理する。'}`;
  }

  const genreDirection = sanitizeElementBreakdownText(caseMemo.videoPromise) ||
    'ジャンル適性 × 視認性 × クリック理由 × 信頼感。';
  return `方向性：
${genreDirection}

参考サムネの文字の強さ・配色・視認性・ジャンル感は活かしつつ、文言・配置・人物ポーズ・素材は丸パクリにならないようにズラす。

${hasCheckResult
  ? '生成画像の良い構図や雰囲気は素材として活かし、Photoshopで文字・情報整理・人物補正・背景整理を行って、提出しやすい品質に仕上げる。'
  : '生成画像チェック結果が未入力のため、ステップ7・8の方針をもとに、Photoshopで仕上げる前提の仮方針として整理する。'}`;
}

function buildShortImagePrompt(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const analysis = caseMemo.referenceThumbnailAnalysisResult;
  const productionSummary = extractFixedSection(analysis, '本番サムネ制作方針まとめ');
  const layoutDirection = extractFixedSection(analysis, '構図の方向性');
  const textColorDirection = extractFixedSection(analysis, '文字・配色・装飾の方向性');
  const goodElements = extractFixedSection(analysis, '本番で真似してよい要素');
  const badElements = extractFixedSection(analysis, '本番で真似しない方がよい要素');
  const caution = extractFixedSection(analysis, '情報商材っぽく見せない注意点');
  const thumbnailText = cleanPromptCopy(caseInfo.thumbnailText) || extractRecommendedMainText(caseInfo, caseMemo);
  const subText = cleanPromptCopy(caseMemo.subAppeal) || extractRecommendedSubText(caseInfo, caseMemo);
  const aim = compactPromptInstruction(
    productionSummary,
    `${caseMemo.mainAppeal || caseInfo.videoTheme || '動画テーマ'}が安心して理解できる、現実的で清潔感のあるサムネイルにする`,
    120,
  );
  const layout = compactPromptInstruction(
    layoutDirection,
    '案件ジャンルとターゲットに合わせて、メイン文字が一瞬で読める構図にする。左文字・右人物、中央文字、下部文字、素材中心構成などから選ぶ',
  );
  const textColor = compactPromptInstruction(
    textColorDirection,
    '白・黒をベースに、テーマに合う色をアクセントで使う。メイン文字は白文字＋黒影、または黄色文字＋黒フチで読みやすくする',
  );
  const allowedMotifs = compactPromptInstruction(
    goodElements,
    isHousingGenre(caseInfo, caseMemo)
      ? '住宅写真、間取り図、設計図、比較表、チェックリスト、住宅模型、家の外観、収納・動線・採光を示す図解'
      : '案件ジャンルに合う資料、商品・サービス素材、情報パネル、比較表、チェックリスト、図解、安心感ある人物',
  );
  const avoidedMotifs = compactPromptInstruction(
    `${badElements}\n${caution}`,
    '札束、高級車、報酬画面、月収表記、金額訴求、赤や金のギラギラ装飾、過剰な集中線、成功者アピール、怪しい情報商材風の演出',
  );

  return `以下の指示に従って、画像を生成してください。プロンプトの評価や改善提案ではなく、画像生成用の指示として扱ってください。

16:9のYouTubeサムネイルを作成してください。

テーマ:
${cleanPromptCopy(caseInfo.videoTheme) || (isHousingGenre(caseInfo, caseMemo) ? '住宅・不動産・間取り系YouTube動画' : '今回の案件ジャンルに合うYouTube動画')}

狙い:
${aim}
ジャンルと関係ない成功演出や過剰な煽りを避け、現実的で清潔感のあるサムネイルにする。

画面構図:
${layout}

メイン文字:
${thumbnailText}

サブ文字:
${subText}

人物の有無と表情:
必要な場合のみ、安心感のある自然な人物を入れる。笑顔または落ち着いた表情にし、過剰な驚き顔や不自然な表情は避ける。

背景:
動画テーマが伝わる背景にする。情報量を増やしすぎず、文字が読みやすい余白を確保する。

配色:
${textColor}

文字装飾:
太めのゴシック体。大きく、読みやすく、黒フチまたは黒影で背景から浮かせる。

入れてよいモチーフ:
${allowedMotifs}

避けるモチーフ:
${avoidedMotifs}`;
}

function buildDirectImagePrompt(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const theme = buildDirectTheme(caseInfo, caseMemo);
  const target =
    cleanPromptCopy(caseInfo.target || caseMemo.assumedTarget) ||
    (isHousingGenre(caseInfo, caseMemo)
      ? '住宅購入・家づくり・間取り・ハウスメーカー選びで後悔したくない視聴者'
      : '今回の動画テーマに関心がある視聴者');
  const mainText =
    cleanPromptCopy(caseInfo.thumbnailText) ||
    extractRecommendedMainText(caseInfo, caseMemo);
  const subText = buildDirectSubText(caseInfo, caseMemo);
  const direction =
    '案件全体から見て一番無難で使いやすい本命案。クリック感、視認性、ジャンル適性、安心感のバランスを取る。参考サムネの良さは反映するが、固定構図や丸パクリにはしない。';

  return `以下の指示に従って、画像を生成してください。プロンプトの評価や改善提案ではなく、画像生成用の指示として扱ってください。

16:9のYouTubeサムネイルを作成してください。

テーマ：
${theme}。

ターゲット：
${target}。

サムネの方向性：
${direction}

画面構図：
${buildFlexibleLayoutInstruction(caseInfo, caseMemo, '標準案')}

右下安全ゾーン：
${buildBottomRightSafetyInstruction()}

情報整理要素：
${buildInformationOrganizationInstruction()}

メイン文字：
${mainText}

サブ文字：
${subText}

人物：
人物を入れる場合は、ターゲットに安心感や信頼感を与える自然な表情にする。人物なしの素材中心構成が参考サムネ分析に合う場合は、人物なしでもよい。過剰な驚き顔、煽り顔、不自然なポーズは避ける。

背景：
今回の案件ジャンルが一瞬で伝わる背景にする。文字が読みやすいように、背景は整理して必要に応じて少し暗くぼかす。情報量を増やしすぎず、余白を確保する。

配色：
${buildDirectColorInstruction(caseInfo, caseMemo)}

文字装飾：
太めのゴシック体。
スマホでも読みやすい大きな文字。
白文字＋黒フチ＋黒影。
重要語だけ黄色またはオレンジで強調する。

入れてよいモチーフ：
${buildAllowedMotifs(caseInfo, caseMemo)}

避けるモチーフ：
${buildAvoidedMotifs(caseInfo, caseMemo)}

注意：
参考元の文言・配置・素材をそのままコピーしない。
参考元の構図・訴求の考え方だけを参考にし、別案として自然なサムネにする。`;
}

type ImagePromptVariant = 'クリック感・注意喚起' | '安心感・信頼感' | '参考チャンネル再現度';

function cleanPromptCopy(value: string): string {
  const cleaned = value
    .replace(/\*\*/g, '')
    .replace(/^[-*・\s]+/, '')
    .replace(/[「」]/g, '')
    .trim();
  if (!cleaned) return '';
  if (isUnsetPromptValue(cleaned)) return '';
  return cleaned;
}

function extractRecommendedMainText(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const analysis = caseMemo.referenceThumbnailAnalysisResult;
  const quotedSafe = analysis.match(/最も安全[^「『\n]*(?:「|『)([^」』\n]{4,24})(?:」|』)/)?.[1];
  if (quotedSafe && !isUnsetPromptValue(quotedSafe)) return quotedSafe;

  const balanceText =
    extractVariantCopy(analysis, ['バランス型', '標準案', '本命', '最も安全', '使いやすい'], 'メイン文字') ||
    extractVariantCopy(analysis, ['ロードマップ重視', '手順重視', '安心感重視', 'クリック感重視'], 'メイン文字');
  if (balanceText) return balanceText;

  const genericMain = analysis.match(/メイン文字\s*[:：]\s*([^\n]+)/)?.[1];
  const cleanedGeneric = cleanPromptCopy(genericMain || '');
  if (cleanedGeneric) return cleanedGeneric;

  return buildFallbackMainText(caseInfo, caseMemo);
}

function extractRecommendedSubText(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const analysis = caseMemo.referenceThumbnailAnalysisResult;
  const balanceText =
    extractVariantCopy(analysis, ['バランス型', '標準案', '本命', '最も安全', '使いやすい'], 'サブ文字') ||
    extractVariantCopy(analysis, ['ロードマップ重視', '手順重視', '安心感重視', 'クリック感重視'], 'サブ文字');
  if (balanceText) return balanceText;

  const genericSub = analysis.match(/サブ文字\s*[:：]\s*([^\n]+)/)?.[1];
  const cleanedGeneric = cleanPromptCopy(genericSub || '');
  if (cleanedGeneric) return cleanedGeneric;

  return buildFallbackSubText(caseInfo, caseMemo);
}

function isNaturalInImageText(value: string): boolean {
  const text = cleanPromptCopy(value);
  if (!text) return false;
  if (text.length > 18) return false;
  return !/参考チャンネル風|見やすさ|専門感|信頼感|分かりやすさ|推測|制作方針|主訴求|副訴求|ターゲット|案件|ロードマップ感/.test(
    text,
  );
}

function buildDirectSubText(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const explicitSub = cleanPromptCopy(caseMemo.subAppeal);
  if (isNaturalInImageText(explicitSub)) return explicitSub;

  const recommendedSub = extractRecommendedSubText(caseInfo, caseMemo);
  if (isNaturalInImageText(recommendedSub)) return recommendedSub;

  return buildFallbackSubText(caseInfo, caseMemo);
}

function buildDirectTheme(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const theme = cleanPromptCopy(caseInfo.videoTheme);
  if (theme) return theme.replace(/（推測）|\(推測\)/g, '').trim();
  return isHousingGenre(caseInfo, caseMemo)
    ? '住宅・不動産・間取り・家づくり系YouTube動画'
    : '今回の案件ジャンルに合うYouTube動画';
}

function isHousingGenre(caseInfo: CaseInfo, caseMemo: CaseMemo): boolean {
  const source = [
    caseInfo.videoTheme,
    caseInfo.titleIdeas,
    caseInfo.target,
    caseMemo.mainAppeal,
    caseMemo.subAppeal,
    caseMemo.assumedTarget,
    caseMemo.targetPain,
    caseMemo.referenceThumbnailAnalysisResult,
  ].join('\n');
  return /住宅|不動産|間取り|家づくり|家作り|注文住宅|マイホーム|新築|工務店|設計|リビング|収納|動線|採光|水回り/.test(
    source,
  );
}

function isCrowdworkGenre(caseInfo: CaseInfo, caseMemo: CaseMemo): boolean {
  const source = [
    caseInfo.videoTheme,
    caseInfo.titleIdeas,
    caseInfo.target,
    caseMemo.mainAppeal,
    caseMemo.subAppeal,
    caseMemo.assumedTarget,
    caseMemo.targetPain,
    caseMemo.referenceThumbnailAnalysisResult,
  ].join('\n');
  return /クラウドワークス|クラウドソーシング|副業|在宅ワーク|案件|プロフィール|提案文|初案件|応募/.test(
    source,
  );
}

function isEnglishLearningGenre(caseInfo: CaseInfo, caseMemo: CaseMemo): boolean {
  const source = [
    caseInfo.videoTheme,
    caseInfo.titleIdeas,
    caseInfo.target,
    caseMemo.mainAppeal,
    caseMemo.subAppeal,
    caseMemo.assumedTarget,
    caseMemo.targetPain,
    caseMemo.referenceThumbnailAnalysisResult,
  ].join('\n');
  return /英語|英会話|英文|英単語|TOEIC|発音|リスニング|シャドーイング|英文法|英語学習/.test(
    source,
  );
}

function buildFallbackMainText(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const theme = cleanPromptCopy(caseInfo.videoTheme);
  if (isHousingGenre(caseInfo, caseMemo)) {
    if (/比較|選ぶ|選び|ポイント/.test(`${theme}\n${caseMemo.mainAppeal}\n${caseMemo.referenceThumbnailAnalysisResult}`)) {
      return '失敗しない比較ポイント';
    }
    if (/危険|注意|失敗|後悔/.test(`${theme}\n${caseMemo.mainAppeal}\n${caseMemo.referenceThumbnailAnalysisResult}`)) {
      return '間取りで後悔しない';
    }
    return '失敗しない間取りの見方';
  }
  return theme || '見るメリットが一瞬で伝わる訴求';
}

function buildFallbackSubText(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  if (isHousingGenre(caseInfo, caseMemo)) return '間取り・住宅選び';
  if (isCrowdworkGenre(caseInfo, caseMemo)) return '初心者向け解説';
  if (isEnglishLearningGenre(caseInfo, caseMemo)) return '英語学習の基本';
  const target = cleanPromptCopy(caseInfo.target || caseMemo.assumedTarget);
  if (!target) return '初心者向け解説';
  return target.length > 12 ? `${target.slice(0, 12)}向け` : `${target}向け`;
}

function buildAudienceRule(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  return isHousingGenre(caseInfo, caseMemo)
    ? `このサムネは誰に向けたものかを最優先で考える。
住宅・間取り・不動産系なので、基本的には「家を建てたい人」「住宅購入を考えている人」「間取りで失敗したくない人」向けにする。
サムネ制作者、営業担当者、案件を受けたい制作者向けの文言にしない。
NG例：依頼を見る、提案を作る、信頼を得る、案件ロードマップ、住宅案件の取り方。
OK例：間取りの失敗を防ぐ、後悔しない家づくり、プロが見る間取りの注意点、収納・動線・採光をチェック、知らないと損する間取り。`
    : `このサムネは誰に向けたものかを最優先で考える。
案件ジャンル、動画テーマ、ターゲットに合わせ、視聴者が見たい内容にする。
別ジャンルの過去案件や、サムネ制作者向け・営業担当者向けの文言にしない。`;
}

function buildGenreMotifInstruction(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  if (isHousingGenre(caseInfo, caseMemo)) {
    return `住宅・不動産・間取り系として、背景やモチーフは住宅視聴者向けに合わせる。
使ってよいモチーフ：間取り図、住宅模型、家の外観、明るいリビング、設計図、チェックリスト、住宅写真、家族が暮らすイメージ、収納・動線・採光を示す図解。
避けるモチーフ：クラウドソーシング風画面、案件管理画面、報酬画面、PC上の案件一覧、仕事依頼の画面、提案書作成画面。`;
  }
  if (isCrowdworkGenre(caseInfo, caseMemo)) {
    return `クラウドワークス・副業・在宅ワーク系として、背景やモチーフは初心者が作業を始める場面に合わせる。
使ってよいモチーフ：PC画面、案件一覧、プロフィール、提案文、初心者マーク、ロードマップ、作業デスク。
ただし、札束、報酬画面、月収表記、過剰な成功演出は避ける。`;
  }
  if (isEnglishLearningGenre(caseInfo, caseMemo)) {
    return `英語学習系として、背景やモチーフは学習者が勉強している場面に合わせる。
使ってよいモチーフ：英単語カード、ノート、英文、音声波形、スマホ学習、教材、発音練習、学習者。
ただし、今回の英語学習と関係ない副業画面や住宅素材を固定で使わない。`;
  }
  return `背景やモチーフは今回の案件ジャンルに合わせる。
過去案件の画面、管理画面、報酬画面、仕事依頼の画面などを、今回のジャンルと無関係に固定で使わない。`;
}

function buildAllowedMotifs(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  if (isHousingGenre(caseInfo, caseMemo)) {
    return '間取り図、住宅模型、家の外観、明るいリビング、設計図、チェックリスト、住宅写真、家族が暮らすイメージ、収納・動線・採光を示す図解。';
  }
  if (isCrowdworkGenre(caseInfo, caseMemo)) {
    return 'PC画面、案件一覧、プロフィール、提案文、初心者マーク、ロードマップ、作業デスク。';
  }
  if (isEnglishLearningGenre(caseInfo, caseMemo)) {
    return '英単語カード、ノート、英文、音声波形、スマホ学習、教材、発音練習、学習者。';
  }
  return '案件ジャンルに合う背景・資料・商品・サービス素材・図解・比較表・チェックリスト・ターゲットに安心感を与える人物。';
}

function buildAvoidedMotifs(caseInfo: CaseInfo, caseMemo: CaseMemo, extraAvoid = ''): string {
  const common =
    '札束、高級車、報酬画面、月収表記、過剰な金額訴求、赤や金のギラギラ装飾、過剰な集中線、成功者アピール、怪しい情報商材風の演出。';
  const housing =
    '住宅系では、クラウドソーシング風画面、案件管理画面、PC上の案件一覧、仕事依頼の画面、提案書作成画面、依頼を見る、提案を作る、信頼を得る、案件ロードマップ、住宅案件ロードマップを使わない。';
  const crowdwork =
    '今回の案件ジャンルと関係ない成功演出、金額訴求、報酬画面、案件獲得風の表現、過去案件由来のモチーフは使わない。';
  const english =
    '英語学習系では、副業案件画面、住宅写真、間取り図など別ジャンルのモチーフを使わない。';
  return [
    extraAvoid,
    common,
    isHousingGenre(caseInfo, caseMemo) ? housing : '',
    isCrowdworkGenre(caseInfo, caseMemo) ? crowdwork : '',
    isEnglishLearningGenre(caseInfo, caseMemo) ? english : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildFlexibleLayoutInstruction(caseInfo: CaseInfo, caseMemo: CaseMemo, patternName: string): string {
  const genreLayoutHint = isHousingGenre(caseInfo, caseMemo)
    ? '住宅系なら、左文字・右人物、左人物・右住宅写真、中央文字、下部文字、間取り図中心などを許容する。'
    : isCrowdworkGenre(caseInfo, caseMemo)
      ? 'クラウドワークス・副業系なら、人物＋PC画面、資料中心、ロードマップ風、文字中心などを許容する。'
      : isEnglishLearningGenre(caseInfo, caseMemo)
        ? '英語学習系なら、人物＋教材、単語カード中心、スマホ学習画面、文字中心などを許容する。'
        : '案件ジャンルに合う複数の構図を許容する。';
  const referencePriority =
    patternName === 'C案'
      ? '参考サムネ分析結果の構図の考え方を強めに反映する。'
      : '参考サムネ分析結果に合う形を選ぶ。';
  return `案件ジャンルとターゲットに合わせて、メイン文字が一瞬で読める構図にする。
人物、商品・サービスを表す素材、図解、比較表、チェックリスト、背景写真などを使い、主訴求がすぐ伝わるようにする。
${genreLayoutHint}
構図は、左文字・右人物、左人物・右情報パネル、中央文字、下部文字、人物なしの素材中心構成など、${referencePriority}
固定配置と完全一致させることより、その構図としてサムネが成立していることを優先する。`;
}

function buildInformationOrganizationInstruction(): string {
  return `必要に応じて、4ステップ表示、チェックリスト、比較表、図解、赤丸、矢印、ランキング風表示などを使う。
必ず4ステップに固定せず、今回の主訴求に最も合う情報整理にする。
情報整理要素がない構図でも、メイン文字・人物・背景素材だけで訴求が伝わるなら問題ない。`;
}

function buildDirectColorInstruction(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  if (isHousingGenre(caseInfo, caseMemo)) {
    return 'ジャンルと参考サムネ分析結果に合う配色にする。住宅系では、ネイビー、白、黒をベースに、黄色またはオレンジを重要語のアクセントに使う。背景と文字のコントラストを強くし、スマホでも読みやすくする。過去案件の色を固定で流用しない。';
  }
  return 'ジャンルと参考サムネ分析結果に合う配色にする。背景と文字のコントラストを強くし、スマホでも読みやすくする。過去案件の色を固定で流用しない。';
}

function buildBottomRightSafetyInstruction(short = false): string {
  return short
    ? '右下はYouTubeの動画時間表示で隠れる可能性があるため、重要な文字・顔・ロゴ・結論は置かない。'
    : `YouTubeの動画時間表示で右下が隠れる可能性があるため、右下には重要な文字・人物の顔・ロゴ・結論を置かない。
右下に図表・間取り図・装飾を置く場合は、多少隠れても問題ない補助要素として扱う。
重要な文字や主訴求は、中央寄り・左側・上側など、見切れにくい位置に配置する。`;
}

function buildStepSelfCheck(): string {
  return `生成前の自己チェック：
- 今回の案件ジャンルと関係ない過去案件ワードが混ざっていないか
- 視聴者向けではなく制作者向けの内容になっていないか
- 参考チャンネル風だが丸パクリになっていないか
- メイン文字が未決定の表示のままになっていないか
- 背景・モチーフが今回のジャンルに合っているか`;
}

function extractVariantCopy(
  analysisResult: string,
  variantKeywords: string[],
  label: 'メイン文字' | 'サブ文字',
): string {
  if (!analysisResult.trim()) return '';

  for (const keyword of variantKeywords) {
    const index = analysisResult.indexOf(keyword);
    if (index === -1) continue;

    const chunk = analysisResult.slice(index, index + 900);
    const match = chunk.match(new RegExp(`${label}\\s*[:：]\\s*([^\\n]+)`));
    if (match?.[1]) return cleanPromptCopy(match[1]);
  }

  return '';
}

function buildActionOrientedMainText(baseText: string, theme: string): string {
  const source = cleanPromptCopy(baseText || theme);
  if (!source) return '具体的な進め方';
  if (/方法|手順|流れ|進め方|取り方|始め方|やり方/.test(source)) return source;
  return `${source}の進め方`;
}

function buildRoadmapMainText(baseText: string, theme: string): string {
  const source = cleanPromptCopy(baseText || theme);
  if (!source) return '実践ロードマップ';
  if (/ロードマップ|ステップ/.test(source)) return source;
  if (/までの手順/.test(source)) return source.replace(/までの手順.*$/, 'ロードマップ');
  if (/の手順/.test(source)) return source.replace(/の手順.*$/, 'ロードマップ');
  if (/手順/.test(source)) return source.replace(/手順.*$/, 'ロードマップ');
  if (/流れ/.test(source)) return source;
  return `${source}ロードマップ`;
}

function buildRoadmapSubText(baseText: string, mainText: string): string {
  const source = cleanPromptCopy(baseText);
  if (/次に|やること|順番|ステップ|流れ|登録後|準備/.test(source)) return source;
  if (/初案件/.test(mainText)) return '登録後にやること';
  if (/ロードマップ|手順|流れ|ステップ/.test(mainText)) return '次にやること';
  return '順番に進める';
}

function buildTargetSupplement(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const target = cleanPromptCopy(caseInfo.target || caseMemo.assumedTarget);
  if (target.includes('初心者')) return '初心者向け';
  if (!target) return cleanPromptCopy(caseMemo.subAppeal) || '対象者向け';
  return target.length > 16 ? `${target.slice(0, 16)}向け` : `${target}向け`;
}

function buildStepInstruction(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const analysisResult = caseMemo.referenceThumbnailAnalysisResult;
  const stepHint =
    extractFixedSection(analysisResult, '本番サムネ制作方針まとめ') ||
    extractFixedSection(analysisResult, '構図の方向性') ||
    '';
  const fallbackSteps = isHousingGenre(caseInfo, caseMemo)
    ? '1 動線を見る、2 収納を見る、3 採光を見る、4 後悔を防ぐ。別案として、1 間取り確認、2 生活動線、3 収納量、4 失敗回避。'
    : '動画テーマと本番主訴求に合う4ステップを自然に作る。別案件由来の固定文言は使わない。';

  return stepHint.trim()
    ? `情報パネルには、案件情報・本番主訴求・ステップ7の参考サムネ分析結果に合う4ステップを表示する。ステップ7分析結果の手順案が使える場合はそれを優先し、スマホでも読みやすい短い言葉に整理する。過去案件の「依頼を見る」「提案を作る」「信頼を得る」などの固定文言は、今回のジャンルに合わない限り使わない。`
    : `情報パネルには、${fallbackSteps} 4ステップの文言は視聴者向けにし、サムネ制作者や営業担当者向けの内容にしない。`;
}

function buildVariantImagePrompt(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
  variant: ImagePromptVariant,
): string {
  const theme = caseInfo.videoTheme || '制作対象動画のテーマ';
  const baseMainText = caseInfo.thumbnailText.trim();
  const cleanSubAppeal = caseMemo.subAppeal.replace(/^[-*・\s]+/, '').trim();
  const analysisResult = caseMemo.referenceThumbnailAnalysisResult;
  const safeMainText = cleanPromptCopy(baseMainText) || extractRecommendedMainText(caseInfo, caseMemo);
  const safeSubText = cleanPromptCopy(cleanSubAppeal) || extractRecommendedSubText(caseInfo, caseMemo);
  const clickMainText =
    extractVariantCopy(analysisResult, ['クリック感重視', 'クリック感', '注意喚起', '失敗回避', '見落とし'], 'メイン文字') ||
    buildActionOrientedMainText(safeMainText, theme);
  const clickSubCandidate =
    extractVariantCopy(analysisResult, ['クリック感重視', 'クリック感', '注意喚起', '失敗回避', '見落とし'], 'サブ文字') ||
    buildTargetSupplement(caseInfo, caseMemo);
  const trustMainText =
    extractVariantCopy(analysisResult, ['安心感重視', '安心感', '信頼感', '初心者向け'], 'メイン文字') || safeMainText;
  const trustSubCandidate =
    extractVariantCopy(analysisResult, ['安心感重視', '安心感', '信頼感', '初心者向け'], 'サブ文字') || safeSubText;
  const referenceMainText =
    extractVariantCopy(
      analysisResult,
      ['参考チャンネル再現', '参考チャンネル寄せ', '参考サムネ', '大文字インパクト', 'クリック感重視'],
      'メイン文字',
    ) || clickMainText;
  const referenceSubCandidate =
    extractVariantCopy(
      analysisResult,
      ['参考チャンネル再現', '参考チャンネル寄せ', '参考サムネ', '大文字インパクト', 'クリック感重視'],
      'サブ文字',
    ) || safeSubText;
  const clickSubText = isNaturalInImageText(clickSubCandidate)
    ? cleanPromptCopy(clickSubCandidate)
    : buildFallbackSubText(caseInfo, caseMemo);
  const trustSubText = isNaturalInImageText(trustSubCandidate)
    ? cleanPromptCopy(trustSubCandidate)
    : buildFallbackSubText(caseInfo, caseMemo);
  const referenceSubText = isNaturalInImageText(referenceSubCandidate)
    ? cleanPromptCopy(referenceSubCandidate)
    : buildFallbackSubText(caseInfo, caseMemo);
  const variantConfig = {
    'クリック感・注意喚起': {
      mainText: clickMainText,
      subText: clickSubText,
      aim:
        'クリック感・注意喚起を強める案。\n不安ワード、失敗回避、見落とし、注意点などを使ってクリック理由を強める。\nただし、煽りすぎ・断定しすぎ・情報商材感は避ける。',
      layout: buildFlexibleLayoutInstruction(caseInfo, caseMemo, 'A案'),
      color:
        'ジャンルに合うベースカラーを使い、重要語だけ強いアクセント色で目立たせる。\n赤や金のギラギラ装飾は使わず、注意喚起でも清潔感を残す。',
      person:
        '人物を入れる場合は、少し注意を促す表情や指差し程度にする。\n過剰な驚き顔、煽り顔、恐怖を煽る表情は避ける。',
      background:
        '案件ジャンルが一瞬で伝わる背景や素材を使う。\n文字が読みやすいように背景を整理し、情報量を増やしすぎない。',
      decoration:
        '太めのゴシック体。\nスマホでも読みやすい大きな文字。\n白文字＋黒影、または黄色文字＋黒フチで背景からしっかり浮かせる。\n安心感重視なので、派手すぎる装飾や強すぎる集中線は使わない。',
      avoid:
        '煽りすぎ、断定しすぎ、誰でも簡単、絶対、月収表記、過剰な不安煽り、赤金ギラギラ、怪しい広告風の演出。',
    },
    '安心感・信頼感': {
      mainText: trustMainText,
      subText: trustSubText,
      aim:
        '安心感・信頼感を強める案。\n初心者向け、分かりやすさ、整理感、専門家感、清潔感を重視する。\nただし、弱すぎてクリック理由が消えないようにする。',
      layout: buildFlexibleLayoutInstruction(caseInfo, caseMemo, 'B案'),
      color:
        'ジャンルに合う落ち着いた配色にする。\n白・黒・寒色系や自然なアクセント色を中心に、清潔感と信頼感を出す。',
      person:
        '人物を入れる場合は、落ち着いた説明役・専門家・案内役の雰囲気にする。\n過剰な驚き顔、煽り顔、自信満々すぎる表情は避ける。',
      background:
        '案件ジャンルに合う明るく整理された背景にする。\n余白を確保し、文字と素材がぶつからないようにする。',
      decoration:
        '太めのゴシック体。\nスマホでも読みやすい大きな文字。\n白文字＋黒影、または黄色文字＋黒フチで背景からしっかり浮かせる。',
      avoid:
        '弱すぎて内容が伝わらない構図、説明文だらけの文字、怪しい広告感、過剰な成功演出。',
    },
    '参考チャンネル再現度': {
      mainText: referenceMainText,
      subText: referenceSubText,
      aim:
        '参考チャンネル再現度を強める案。\n参考サムネの文字の強さ、配色、視認性、構図の考え方、ジャンル感を強めに反映する。\nただし、文言・人物配置・色・アイコン・背景をそのままコピーしない。',
      layout: buildFlexibleLayoutInstruction(caseInfo, caseMemo, 'C案'),
      color:
        '参考サムネ分析結果の配色・文字装飾の考え方を強めに反映する。\nただし、同じ色の組み合わせをそのままコピーせず、今回のジャンルに合う範囲で置き換える。',
      person:
        '人物を入れる場合は、参考チャンネルの雰囲気に近い役割や表情にする。\nただし、同じ人物配置・同じポーズ・同じ表情の丸パクリにはしない。',
      background:
        '参考サムネの背景処理や情報量を参考にしつつ、案件ジャンルに合う素材へ置き換える。\n背景・アイコン・パネルをそのままコピーしない。',
      decoration:
        '太めのゴシック体。\nスマホでも読みやすい大きな文字。\n白文字＋黒影、または黄色文字＋黒フチで背景からしっかり浮かせる。',
      avoid:
        '参考元の同じ文言、同じ人物配置、同じ色、同じアイコン、同じ背景、丸パクリに見える構図。',
    },
  }[variant];

  return `以下の指示に従って、画像を生成してください。プロンプトの評価や改善提案ではなく、画像生成用の指示として扱ってください。

16:9のYouTubeサムネイルを作成してください。

パターン：
${variant}

テーマ：
${theme}

${buildTitleHandlingForDirectPrompt(caseInfo)}

${buildProductionModeInstruction(caseInfo)}
${buildSampleProductionNotice(caseInfo)}

${buildSampleTargetImagePromptBlock(caseInfo, caseMemo)}

${buildSampleModeInformationPriority(caseInfo)}

共通注意：
最重要：
過去案件の文言・構図・モチーフを流用しない。
今回の案件ジャンル、動画テーマ、ターゲット、参考サムネ分析結果に合う内容だけを使う。
別案件の文言が混ざりそうな場合は、必ず今回のジャンルに合わせて置き換える。

具体的な文字は、案件情報・本番主訴求・本番副訴求・ステップ7分析結果に合わせる。
過去案件専用の文言を、他案件でも固定で使わない。
案件ジャンルと関係ない過去案件ワードやモチーフを固定で出さない。例：住宅系にクラウドソーシング画面を混ぜる、英語学習系に間取り図を混ぜる、など。
サブ文字に「*」や「・」などの箇条書き記号を出さない。
画像生成用プロンプトとして自然な文章にする。

${buildAudienceRule(caseInfo, caseMemo)}

${buildGenreMotifInstruction(caseInfo, caseMemo)}

狙い：
${variantConfig.aim}

画面構図：
${variantConfig.layout}

右下安全ゾーン：
${buildBottomRightSafetyInstruction(true)}

情報整理要素：
${buildInformationOrganizationInstruction()}

メイン文字：
${variantConfig.mainText}

サブ文字：
${variantConfig.subText}

最終文字確定ルール：
最終的なメイン文字・サブ文字は、ステップ7の推奨文字案を優先して確定する。
空欄や未決定を示す仮表示は、画像内にも完成プロンプト内にも出さない。
ユーザーが明確にサムネ文字を指定している場合のみ、その文字を最優先する。

人物：
${variantConfig.person}

背景：
${variantConfig.background}

配色：
${variantConfig.color}

文字装飾：
${variantConfig.decoration}

入れてよいモチーフ：
${buildAllowedMotifs(caseInfo, caseMemo)}

避けるモチーフ：
${buildAvoidedMotifs(caseInfo, caseMemo, variantConfig.avoid)}

${buildStepSelfCheck()}`;
}

function buildGeneratedImageCheckPrompt(caseInfo: CaseInfo, caseMemo: CaseMemo): string {
  const target =
    cleanPromptCopy(caseInfo.target || caseMemo.assumedTarget) ||
    (isHousingGenre(caseInfo, caseMemo)
      ? '住宅購入・家づくり・間取りで失敗したくない視聴者'
      : '今回の動画テーマに関心がある視聴者');
  const mainAppeal = cleanPromptCopy(caseMemo.mainAppeal || caseInfo.thumbnailText) || extractRecommendedMainText(caseInfo, caseMemo);
  const subAppeal = cleanPromptCopy(caseMemo.subAppeal) || extractRecommendedSubText(caseInfo, caseMemo);
  const thumbnailGoal =
    cleanPromptCopy(caseMemo.videoPromise) ||
    (isHousingGenre(caseInfo, caseMemo)
      ? '住宅・間取り・住宅選びの判断基準や比較ポイントが一瞬で分かること。過剰な不安煽りではなく、現実的で清潔感があり、安心して見られること。'
      : '対象者が見るメリットを一瞬で理解できること。ジャンルと関係ない成功演出や過剰な煽りを避け、現実的で清潔感があること。');
  const idealDirection = isHousingGenre(caseInfo, caseMemo)
    ? '住宅・不動産・間取り系の視聴者向けに、メイン文字が一瞬で読める構図にする。人物、住宅写真、間取り図、設計図、比較表、チェックリストなどを使い、専門感と安心感を出す。構図は、左に大きな文字・右に人物/住宅要素、左に人物・右に情報パネル、中央に大きな文字、下部に大きな文字など、複数の形を許容する。ただし、メイン文字の視認性、住宅ジャンルらしさ、参考チャンネル風の強さ、丸パクリ回避を優先して評価する。'
    : '今回の案件ジャンルの視聴者向けに、メイン文字と主訴求が一瞬で読める構図にする。人物、背景写真、図解、情報パネル、比較表、チェックリストなどは案件に合う範囲で使う。構図は、左文字・右人物、左人物・右情報パネル、中央文字、下部文字など複数の形を許容する。ただし、メイン文字の視認性、ジャンル適性、訴求の伝わりやすさ、丸パクリ回避を優先して評価する。';
  const avoidDirection =
    cleanPromptCopy(caseInfo.avoidExpressions) ||
    cleanPromptCopy(caseMemo.avoidAppeal) ||
    '札束、高級車、報酬画面、月収表記、金額訴求、赤や金のギラギラ装飾、過剰な集中線、成功者アピール、怪しい情報商材風の演出。';
  const strictEvaluationCriteria = isHousingGenre(caseInfo, caseMemo)
    ? `固定で厳しく見る基準：
- 住宅・不動産・間取り系の視聴者向けになっているか
- 制作者向け、案件獲得向け、クラウドソーシング向けにズレていないか
- メイン文字がスマホでも読めるか
- 主訴求が一瞬で伝わるか
- 怪しい情報商材風に見えないか
- 参考チャンネル風ではあるが丸パクリに見えないか
- Photoshopで仕上げられる生成素材か`
    : `固定で厳しく見る基準：
- 今回の案件ジャンルの視聴者向けになっているか
- 制作者向け、案件獲得向けなど別目的にズレていないか
- メイン文字がスマホでも読めるか
- 主訴求が一瞬で伝わるか
- 怪しい広告風に見えないか
- 参考元の丸パクリに見えないか
- Photoshopで仕上げられる生成素材か`;
  const flexibleEvaluationCriteria = isHousingGenre(caseInfo, caseMemo)
    ? `画像ごとに柔軟に見る基準：
- 人物が左か右か
- 情報パネルが右か下か
- 比較表が右か下か
- 文字が左か下か中央か
- 背景が住宅写真か間取り図か設計図か
- 青パネルを使っているかどうか`
    : `画像ごとに柔軟に見る基準：
- 人物が左か右か
- 情報パネルが右か下か
- 文字が左か下か中央か
- 背景が写真か図解か情報パネルか
- アクセント色やパネルの有無
- 比較表・チェックリスト・図解の配置`;

  return `あなたはYouTubeサムネイル制作に強いアートディレクターです。
添付した画像を見ながら確認してください。これは完成品ではなく、Photoshopで仕上げる前の生成素材です。

画像生成で崩れやすい細かい日本語文字は、Photoshopで修正する前提で見てください。
ただし、サムネとしての構図・訴求・視認性・怪しさ・修正優先度は厳しめに確認してください。

案件情報：
動画テーマ：
${cleanPromptCopy(caseInfo.videoTheme) || (isHousingGenre(caseInfo, caseMemo) ? '住宅・不動産・間取り系YouTube動画' : '今回の案件ジャンルに合うYouTube動画')}

タイトル案：
${cleanPromptCopy(caseInfo.titleIdeas) || '参考チャンネル・ステップ5・ステップ7から仮訴求を設定'}

タイトル案の扱い：
${buildTitleHandlingForImageCheck(caseInfo)}

${buildProductionModeCheckInstruction(caseInfo)}

${buildSampleTargetImagePromptBlock(caseInfo, caseMemo)}

本番の主訴求：
${mainAppeal}

本番の副訴求：
${subAppeal}

ターゲット：
${target}

サムネで伝えたいこと：
${thumbnailGoal}

理想の方向性：
${idealDirection}

避けたい方向性：
${avoidDirection}

評価方針：
構図は、画像生成結果ごとに変わるため、固定配置と完全一致しているかではなく、その構図としてサムネが成立しているかを評価してください。
人物が左か右か、文字が左か下か、比較表や情報整理要素が右か下かは、必ずしも減点対象にしないでください。
減点するのは、メイン文字が読めない、訴求が伝わらない、今回のジャンルに見えない、怪しく見える、余白が悪い、丸パクリに見える場合です。

${strictEvaluationCriteria}

${flexibleEvaluationCriteria}

右下安全ゾーン：
YouTubeの動画時間表示で右下が隠れる可能性があるため、右下に重要な文字・人物の顔・ロゴ・結論・比較結果が置かれていないか確認してください。
右下にある図表・間取り図・装飾が多少隠れても問題ない補助要素ならOKです。
重要情報が右下に寄りすぎている場合は、Photoshopで上または左へ移動する修正を提案してください。
重要要素：メイン文字、サブ文字、人物の顔、ロゴ、結論、重要な数字、比較結果、チェックすべき項目名。
補助要素：背景写真、間取り図の端、装飾、矢印の一部、表の余白、雰囲気用の図、読ませる必要のない細部。

確認してほしいこと：

1. このサムネは、動画テーマと主訴求に合っているか
2. 初心者が「自分向けだ」と一瞬で分かるか
3. 本番の主訴求が十分に目立っているか
4. 本番の副訴求が伝わるか
5. 比較表、チェックリスト、間取り図、情報パネルなどの情報整理要素がある場合、それは分かりやすく機能しているか。情報整理要素がない構図でも、メイン文字・人物・住宅モチーフや案件ジャンルのモチーフだけで訴求が伝わっていれば問題ない。
6. 今回の案件ジャンルと関係ない怪しい広告っぽさが出ていないか
7. スマホ表示でも読めそうか
8. 文字の正確さ、文字位置、余白、フチ・影はPhotoshopで直せる範囲か
9. スマホでの読みやすさに問題がないか
10. 画像生成で作り直すべきレベルか、Photoshop修正で十分なレベルか
11. 右下に動画時間表示で隠れそうな重要要素がないか。重要な文字や比較結果が右下にある場合は、少し上または左へ移動する修正を提案してください。
12. 修正する場合の優先順位
${buildSampleModeCheckItems(caseInfo)}

出力形式：

## 総合判定

「このままPhotoshop仕上げに進んでよい」または「画像生成からやり直した方がよい」で判定してください。

## 良い点

構図、訴求、配色、人物やモチーフ、情報整理、怪しくなさの観点で良い点を書いてください。

## 気になる点

実案件で使う前に気になる点を書いてください。

## Photoshopで修正すべき点

Photoshopで直せばよい箇所を、優先順位つきで書いてください。
右下に重要要素がある場合は、以下の考え方で提案してください。
右下はYouTubeの動画時間表示で隠れる可能性があるため、重要な文字や比較結果は少し上または左へ移動してください。
右下に残す場合は、背景・装飾・間取り図の端など、隠れても問題ない補助要素にしてください。

## 右下安全ゾーンの確認

- 動画時間表示で隠れそうな重要要素があるか：
- 隠れても問題ない補助要素か：
- Photoshopで移動・調整すべきか：

## 画像生成からやり直すべき点

Photoshopでは直しにくく、再生成した方がよい問題があれば書いてください。

## 最終評価

100点満点で評価してください。
以下も個別点を出してください。

* 構図
* 訴求
* 視認性
* 安心感
* 怪しくなさ
* Photoshop仕上げやすさ`;
}

function buildPhotoshopElementBreakdownResult(
  caseInfo: CaseInfo,
  caseMemo: CaseMemo,
): string {
  const isHousing = isHousingGenre(caseInfo, caseMemo);
  const theme = buildDirectTheme(caseInfo, caseMemo);
  const target =
    cleanPromptCopy(caseInfo.target || caseMemo.assumedTarget) ||
    (isHousing ? '住宅購入・家づくり・間取りで失敗したくない視聴者' : '今回の動画テーマに関心がある視聴者');
  const mainText =
    cleanPromptCopy(caseInfo.thumbnailText) ||
    cleanPromptCopy(caseMemo.mainAppeal) ||
    extractRecommendedMainText(caseInfo, caseMemo);
  const subText = buildDirectSubText(caseInfo, caseMemo);
  const checkResult = caseMemo.generatedImageCheckResult.trim();
  const directionSummary = buildElementDirectionSummary(caseInfo, caseMemo, Boolean(checkResult));
  const checkNotice = checkResult
    ? ''
    : `\nステップ9の生成画像チェック結果が未入力です。\n先に生成画像チェック結果を貼り付けると、より正確なPhotoshop要素分解ができます。\nここではステップ7・8の情報をもとにした仮の要素分解として作成しています。\n`;
  const layerMotifs = isHousing
    ? {
        background: '住宅写真、室内写真、間取り図風背景、設計図風素材、暗めオーバーレイ',
        person: '専門家風人物、明るさ補正、輪郭の白フチまたは光彩',
        info: '比較表、チェックリスト、間取り図、赤丸、矢印、○△◎などの記号',
      }
    : {
        background: '案件ジャンルに合う背景写真、資料、商品・サービス素材、暗めオーバーレイ',
        person: '必要に応じた人物、明るさ補正、輪郭の白フチまたは光彩',
        info: '比較表、チェックリスト、図解、赤丸、矢印、重要ポイントの記号',
      };

  return `# Photoshop支援アプリへ渡す要素分解${checkNotice}

## 1. サムネ全体の目的

${theme}のサムネイルを、${target}に向けて分かりやすく見せる。
主訴求は「${mainText}」。生成画像は完成品としてそのまま使わず、Photoshopで文字・情報整理・人物まわり・背景を整えて、応募用サンプルまたは本番候補として見せられる品質に仕上げる。

## 2. 画像の方向性

${directionSummary}

見せたい印象：
- メイン文字がスマホでも一瞬で読める
- 今回の案件ジャンルだとすぐ分かる
- 専門感・信頼感・整理感がある
- 怪しい広告や過剰な煽りに見えない
- 参考チャンネル風だが丸パクリではない

避けたい印象：
- 生成AIのままの崩れた文字や表に見える
- 別ジャンルや過去案件のモチーフに見える
- 重要情報が右下の動画時間表示で隠れる
- 参考元の文言・配置・素材をそのまま真似しているように見える

## 3. メイン文字

メイン文字：
${mainText}

役割：
サムネで一番読ませる主訴求。生成画像の文字はそのまま使わず、Photoshopで正式な文字レイヤーとして打ち直す。

おすすめ装飾：
- 太めのゴシック体
- 白文字または黄色文字
- 太い黒フチ
- 濃いドロップシャドウ
- スマホ表示で最優先に読めるサイズ

## 4. サブ文字

サブ文字：
${subText}

役割：
メイン文字だけでは伝わりにくいジャンル・対象者・補足訴求を短く伝える。

装飾：
- 小さくしすぎない
- 背景帯または余白を使って読みやすくする
- 右下の動画時間表示に被らないよう、右端・下端から余白を取る

## 5. レイヤー構成案

### 背景グループ

- ${layerMotifs.background}
- 文字を邪魔しないように、必要に応じて少し暗くする
- 生成画像の雰囲気やジャンル感は活かしてよい

### 人物グループ

- ${layerMotifs.person}
- 人物の顔は右下ではなく、動画時間表示に被らない位置に置く
- 生成感が強い部分は軽く補正する

### 文字グループ

- メイン文字「${mainText}」
- サブ文字「${subText}」
- 文字フチ、影、背景帯、文字間、行間
- 生成文字は使わずPhotoshopで作り直す

### 情報整理グループ

- ${layerMotifs.info}
- 細かい日本語や表内文字はPhotoshopで作り直す
- スマホでは「比較・整理されている雰囲気」と重要記号が見えればよい

### 装飾グループ

- 赤丸、矢印、チェックマーク、強調線、光彩
- 入れすぎず、視線誘導用に1〜2個程度を優先する
- 右下に置く場合は、隠れても問題ない補助要素にする

## 6. 右下安全ゾーンの注意

YouTubeでは右下に動画時間表示が重なる可能性がある。

右下に置いてはいけないもの：
- メイン文字
- サブ文字の重要部分
- 人物の顔
- ロゴ
- 結論
- 重要な数字
- 重要な比較結果
- チェックすべき項目名

右下に置いてもよいもの：
- 背景の一部
- 図解や間取り図の端
- 表の余白
- 装飾
- 矢印の一部
- 読ませる必要のない細部

重要情報が右下に寄りすぎている場合は、Photoshopで少し上または左へ移動する。

## 7. Photoshop修正優先度

優先度1：メイン文字を打ち直す
生成文字は使わず、正式な文字レイヤーとして作る。フチ・影・文字間・サイズを整える。

優先度2：サブ文字帯を整える
サブ文字の背景帯、余白、位置を調整する。下端・右下に寄りすぎないようにする。

優先度3：情報整理要素を作り直す
比較表、チェックリスト、図解、細かい日本語はPhotoshopでシンプルに作り直す。

優先度4：図解・装飾の見せ方を整理する
赤丸・矢印・チェックマークを整理し、情報過多にならないようにする。

優先度5：人物補正
顔を少し明るくする。輪郭に薄い白フチまたは光彩を入れる。生成感が強い部分を補正する。

優先度6：背景整理
文字裏を暗くする。背景と情報整理要素が喧嘩しないよう、明暗差と余白を調整する。

## 8. そのまま活かせる要素

- 全体構図の方向性
- 背景のジャンル感
- 人物の雰囲気
- 配色の方向性
- 図解や情報整理がある雰囲気
- 参考チャンネル風の文字の強さや視認性

## 9. 作り直すべき要素

- メイン文字
- サブ文字
- 表やチェックリスト
- 表内の細かい文字・記号
- 図解内の細かい日本語
- 赤丸や矢印の位置
- 人物の輪郭・明るさ
- 右下安全ゾーンにかかる重要要素

## 10. 完成イメージ

生成画像の雰囲気を残しつつ、Photoshopで文字・表・図解・人物・背景を整理する。
メイン文字「${mainText}」を最優先で読ませ、サブ文字「${subText}」でジャンルや補足訴求を伝える。
右下には重要情報を置かず、隠れても問題ない背景・装飾・図解の端だけにする。
全体として、怪しい煽りではなく、今回のターゲットが「分かりやすそう」「信頼できそう」と感じるサムネに仕上げる。

---

参考元：
ステップ7・8・9の内容を要約して反映済み。
制作モード：${caseInfo.productionMode}`;
}

function CopyButton({
  text,
  confirmMessage,
}: {
  text: string;
  confirmMessage?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button className="copy-button" type="button" onClick={handleCopy}>
      {copied ? 'コピー済み' : 'コピー'}
    </button>
  );
}

function Section({
  id,
  title,
  children,
  defaultOpen = true,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="section" id={id} open={defaultOpen}>
      <summary>{title}</summary>
      <div className="section-body">{children}</div>
    </details>
  );
}

function PromptBox({
  title,
  text,
  copyConfirmMessage,
  onOpenChatGpt,
}: {
  title: string;
  text: string;
  copyConfirmMessage?: string;
  onOpenChatGpt?: () => void;
}) {
  return (
    <div className="prompt-box">
      <div className="prompt-header">
        <h3>{title}</h3>
        <div className="prompt-actions">
          {onOpenChatGpt && (
            <button className="secondary-button" type="button" onClick={onOpenChatGpt}>
              ChatGPTを開く
            </button>
          )}
          <CopyButton text={text} confirmMessage={copyConfirmMessage} />
        </div>
      </div>
      <p className="prompt-flow-note">コピー → ChatGPTへ貼る → 返答をこのアプリへ戻す</p>
      <textarea value={text} readOnly rows={16} />
    </div>
  );
}

function ReferenceValuePanel({ item }: { item: CompetitorThumbnail }) {
  const analysis = buildReferenceAnalysis(item);

  return (
    <div className="reference-value-panel">
      <div className="reference-value-header">
        <h3>参考価値の自動判定</h3>
        <span className={`reference-badge reference-${analysis.referenceValue}`}>
          参考価値: {analysis.referenceValue}
        </span>
      </div>
      <p className="research-date-note">
        調査日: {item.researchDate || '未設定'} / この数字は調査日時点の参考値です
      </p>
      <div className="reference-metrics">
        <div>
          <span>経過日数</span>
          <strong>{analysis.elapsedDays === null ? '計算不可' : `${analysis.elapsedDays}日`}</strong>
          <small>{analysis.recencyLabel}</small>
        </div>
        <div>
          <span>登録者比</span>
          <strong>
            {analysis.subscriberRatio === null ? '計算不可' : `${analysis.subscriberRatio.toFixed(1)}倍`}
          </strong>
          <small>{analysis.ratioLabel}</small>
        </div>
        <div>
          <span>1日あたり再生数</span>
          <strong>{formatNumber(analysis.viewsPerDay)}</strong>
          <small>再生回数 ÷ 経過日数</small>
        </div>
      </div>
      <p className="reference-comment">{analysis.comment}</p>
    </div>
  );
}

function CompetitorOverview({ item, index }: { item: CompetitorThumbnail; index: number }) {
  const analysis = buildReferenceAnalysis(item);
  const shortText = (value: string) => (value.length > 48 ? `${value.slice(0, 48)}...` : value);

  return (
    <div className="competitor-overview">
      <div className="overview-thumb">
        {item.highQualityThumbnailUrl ? (
          <img alt="サムネ画像" src={item.highQualityThumbnailUrl} />
        ) : (
          <span>画像未設定</span>
        )}
      </div>
      <div className="overview-main">
        <h3>
          #{index + 1} {item.videoTitle || '未入力の競合サムネ'}
        </h3>
        <div className="overview-meta">
          <span>{item.channelName || 'チャンネル未入力'}</span>
          <span>再生数: {item.viewCount || '未入力'}</span>
          <span>公開日: {item.publishedAt || '未入力'}</span>
          <span>検索順位: {item.searchRank ? `${item.searchRank}位` : '未取得'}</span>
          <span>検索ワード: {item.searchWord || '未入力'}</span>
          {item.quickJudge && <span>一次判定: {item.quickJudge}</span>}
          {item.quickMemo && <span>一言メモ: {shortText(item.quickMemo)}</span>}
          {item.memo && <span>メモあり</span>}
        </div>
        {(item.imitateGoodPoints || item.imitateBadPoints) && (
          <div className="overview-imitation">
            {item.imitateGoodPoints && <span>真似してよい: {shortText(item.imitateGoodPoints)}</span>}
            {item.imitateBadPoints && <span>真似しない: {shortText(item.imitateBadPoints)}</span>}
          </div>
        )}
      </div>
      <span className={`reference-badge reference-${analysis.referenceValue}`}>
        参考価値: {analysis.referenceValue}
      </span>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [projects, setProjects] = useState<SavedProject[]>(() => loadProjects());
  const [currentProjectId, setCurrentProjectId] = useState(
    () => localStorage.getItem(CURRENT_PROJECT_ID_STORAGE_KEY) || '',
  );
  const [projectName, setProjectName] = useState(
    () => localStorage.getItem(CURRENT_PROJECT_NAME_STORAGE_KEY) || '',
  );
  const [developerMemoText, setDeveloperMemoText] = useState(
    () => localStorage.getItem(DEVELOPER_MEMO_STORAGE_KEY) || DEFAULT_DEVELOPER_MEMO,
  );
  const [chatGptWorkUrl, setChatGptWorkUrl] = useState(
    () => localStorage.getItem(CHATGPT_WORK_URL_STORAGE_KEY) || '',
  );
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => localStorage.getItem(CURRENT_PROJECT_ID_STORAGE_KEY) || '',
  );
  const [projectMessage, setProjectMessage] = useState('');
  const [pastedSearchWords, setPastedSearchWords] = useState('');
  const [chatGptResponseText, setChatGptResponseText] = useState('');
  const [extractedSearchWords, setExtractedSearchWords] = useState<ExtractedSearchWord[]>([]);
  const [extractMessage, setExtractMessage] = useState('');
  const [thumbnailCandidateStatuses, setThumbnailCandidateStatuses] = useState<
    Record<string, Record<string, ThumbnailCandidateStatus>>
  >({});
  const [quickVideoUrl, setQuickVideoUrl] = useState('');
  const [quickSearchWord, setQuickSearchWord] = useState('');
  const [n8nQuery, setN8nQuery] = useState('');
  const [n8nTopic, setN8nTopic] = useState('');
  const [n8nCandidates, setN8nCandidates] = useState<N8nYouTubeCandidate[]>([]);
  const [n8nCandidateFilter, setN8nCandidateFilter] = useState<QuickJudge | 'all'>('all');
  const [n8nLoading, setN8nLoading] = useState(false);
  const [n8nMessage, setN8nMessage] = useState('');
  const [bulkCandidatePromptMessage, setBulkCandidatePromptMessage] = useState('');
  const [videoDetailMessages, setVideoDetailMessages] = useState<Record<string, string>>({});
  const [openCompetitorIds, setOpenCompetitorIds] = useState<Record<string, boolean>>({});
  const [appealDraftMessage, setAppealDraftMessage] = useState('');
  const [thumbnailAnalysisMessages, setThumbnailAnalysisMessages] = useState<Record<string, string>>({});
  const [searchWordCopyMessages, setSearchWordCopyMessages] = useState<Record<string, string>>({});
  const [jobCheckApplyMessage, setJobCheckApplyMessage] = useState('');
  const [backupMessage, setBackupMessage] = useState('');

  function getCurrentWorkflowStepIndex() {
    const positions = workflowSteps
      .map((step, index) => {
        const element = document.getElementById(step.id);
        return element ? { index, top: element.getBoundingClientRect().top } : null;
      })
      .filter((item): item is { index: number; top: number } => Boolean(item));
    const visiblePositions = positions.filter((item) => item.top <= 160);
    const current = visiblePositions[visiblePositions.length - 1];
    if (current) return current.index;
    return positions[0]?.index ?? 0;
  }

  function scrollToWorkflowStep(index: number) {
    const safeIndex = Math.max(0, Math.min(workflowSteps.length - 1, index));
    document.getElementById(workflowSteps[safeIndex].id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  function scrollToPreviousStep() {
    scrollToWorkflowStep(getCurrentWorkflowStepIndex() - 1);
  }

  function scrollToNextStep() {
    scrollToWorkflowStep(getCurrentWorkflowStepIndex() + 1);
  }

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(CURRENT_PROJECT_ID_STORAGE_KEY, currentProjectId);
  }, [currentProjectId]);

  useEffect(() => {
    localStorage.setItem(CURRENT_PROJECT_NAME_STORAGE_KEY, projectName);
  }, [projectName]);

  useEffect(() => {
    localStorage.setItem(DEVELOPER_MEMO_STORAGE_KEY, developerMemoText);
  }, [developerMemoText]);

  useEffect(() => {
    localStorage.setItem(CHATGPT_WORK_URL_STORAGE_KEY, chatGptWorkUrl);
  }, [chatGptWorkUrl]);

  const adoptedCompetitors = useMemo(
    () => state.competitors.filter((item) => item.adoptionStatus === 'あり'),
    [state.competitors],
  );

  const filteredN8nCandidates = useMemo(
    () =>
      n8nCandidates.filter((candidate) =>
        n8nCandidateFilter === 'all'
          ? true
          : (candidate.quickJudge || '') === n8nCandidateFilter,
      ),
    [n8nCandidateFilter, n8nCandidates],
  );

  const numberedFilteredN8nCandidates = useMemo(
    () =>
      filteredN8nCandidates.map((candidate, index) => ({
        candidate,
        displayNumber: index + 1,
      })),
    [filteredN8nCandidates],
  );

  const searchPrompt = useMemo(
    () => buildSearchPrompt(state.caseInfo, state.caseMemo),
    [state.caseInfo, state.caseMemo],
  );
  const jobPostingCheckPrompt = useMemo(
    () => buildJobPostingCheckPrompt(state.jobPostingText),
    [state.jobPostingText],
  );
  const transcriptPrompt = useMemo(
    () => buildTranscriptPrompt(state.caseInfo, state.caseMemo),
    [state.caseInfo, state.caseMemo],
  );
  const appealResultSections = useMemo(
    () => extractAppealResultSections(state.caseMemo.appealAnalysisResult),
    [state.caseMemo.appealAnalysisResult],
  );
  const analysisPrompt = useMemo(
    () => buildAnalysisPrompt(state.caseInfo, state.caseMemo, adoptedCompetitors),
    [state.caseInfo, state.caseMemo, adoptedCompetitors],
  );
  const imagePrompt = useMemo(
    () => buildImagePrompt(state.caseInfo, state.caseMemo, adoptedCompetitors),
    [state.caseInfo, state.caseMemo, adoptedCompetitors],
  );
  const shortImagePrompt = useMemo(
    () => buildDirectImagePrompt(state.caseInfo, state.caseMemo),
    [state.caseInfo, state.caseMemo],
  );
  const imagePromptVariantA = useMemo(
    () => buildVariantImagePrompt(state.caseInfo, state.caseMemo, 'クリック感・注意喚起'),
    [state.caseInfo, state.caseMemo],
  );
  const imagePromptVariantB = useMemo(
    () => buildVariantImagePrompt(state.caseInfo, state.caseMemo, '安心感・信頼感'),
    [state.caseInfo, state.caseMemo],
  );
  const imagePromptVariantC = useMemo(
    () => buildVariantImagePrompt(state.caseInfo, state.caseMemo, '参考チャンネル再現度'),
    [state.caseInfo, state.caseMemo],
  );
  const generatedImageCheckPrompt = useMemo(
    () => buildGeneratedImageCheckPrompt(state.caseInfo, state.caseMemo),
    [state.caseInfo, state.caseMemo],
  );
  const titleModeDisplay = useMemo(
    () => buildTitleModeDisplayText(state.caseInfo),
    [state.caseInfo],
  );
  const isProductionModeUnset = state.caseInfo.productionMode === '未設定';
  const unsetProductionModeCopyConfirm = isProductionModeUnset ? productionModeCopyConfirmMessage() : undefined;

  function updateCaseInfo(key: keyof CaseInfo, value: string) {
    setState((current) => ({ ...current, caseInfo: { ...current.caseInfo, [key]: value } }));
  }

  function updateCaseMemo(key: keyof CaseMemo, value: string) {
    setState((current) => ({ ...current, caseMemo: { ...current.caseMemo, [key]: value } }));
  }

  function showJobCheckApplyMessage(message: string) {
    setJobCheckApplyMessage(message);
    window.setTimeout(() => setJobCheckApplyMessage(''), 2400);
  }

  function showBackupMessage(message: string) {
    setBackupMessage(message);
    window.setTimeout(() => setBackupMessage(''), 3000);
  }

  function exportAllData() {
    const storageData = BACKUP_STORAGE_KEYS.reduce<Record<string, string | null>>((result, key) => {
      result[key] = localStorage.getItem(key);
      return result;
    }, {});
    const backup = {
      app: 'thumbnail-case-support',
      version: 1,
      exportedAt: new Date().toISOString(),
      localStorage: storageData,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thumbnail-support-backup-${formatBackupTimestamp(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showBackupMessage('全データをエクスポートしました。');
  }

  function importAllData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (
      !window.confirm(
        '現在の保存データを上書きする可能性があります。インポートしてよろしいですか？',
      )
    ) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as {
          localStorage?: Record<string, unknown>;
        };
        const importedStorage = parsed.localStorage;
        if (!importedStorage || typeof importedStorage !== 'object') {
          throw new Error('invalid backup');
        }

        BACKUP_STORAGE_KEYS.forEach((key) => {
          const value = importedStorage[key];
          if (typeof value === 'string') {
            localStorage.setItem(key, value);
          } else {
            localStorage.removeItem(key);
          }
        });

        setState(loadState());
        setProjects(loadProjects());
        setCurrentProjectId(localStorage.getItem(CURRENT_PROJECT_ID_STORAGE_KEY) || '');
        setSelectedProjectId(localStorage.getItem(CURRENT_PROJECT_ID_STORAGE_KEY) || '');
        setProjectName(localStorage.getItem(CURRENT_PROJECT_NAME_STORAGE_KEY) || '');
        setDeveloperMemoText(localStorage.getItem(DEVELOPER_MEMO_STORAGE_KEY) || DEFAULT_DEVELOPER_MEMO);
        setChatGptWorkUrl(localStorage.getItem(CHATGPT_WORK_URL_STORAGE_KEY) || '');
        resetTransientWorkspace();
        showBackupMessage('インポートしました。画面の内容を更新しました。');
      } catch {
        showBackupMessage('インポートに失敗しました。バックアップJSONを確認してください。');
      }
    };
    reader.readAsText(file);
  }

  function openChatGptWorkChat() {
    const rawUrl = chatGptWorkUrl.trim();
    const fallbackUrl = 'https://chatgpt.com/';
    let targetUrl = fallbackUrl;

    if (rawUrl) {
      try {
        const parsedUrl = new URL(rawUrl);
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
          throw new Error('unsupported protocol');
        }
        targetUrl = parsedUrl.toString();
      } catch {
        const shouldOpenFallback = window.confirm(
          'ChatGPT作業チャットURLが正しくない可能性があります。代わりに https://chatgpt.com/ を開きますか？',
        );
        if (!shouldOpenFallback) return;
      }
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  }

  function applyJobCheckResultToStepOne() {
    const draft = extractStepOneDraftFromJobCheck(state.jobCheckResultText);
    const entries = Object.entries(draft).filter(([, value]) => value.trim());

    if (entries.length === 0) {
      showJobCheckApplyMessage(
        'ステップ1へ反映できる項目が見つかりませんでした。案件チェック結果に「動画テーマ」「本番の主訴求」などが含まれているか確認してください。',
      );
      return;
    }

    const hasExistingValues =
      (draft.caseName && state.caseInfo.caseName.trim()) ||
      (draft.productionMode && state.caseInfo.productionMode !== draft.productionMode) ||
      (draft.videoTheme && state.caseInfo.videoTheme.trim()) ||
      (draft.titleIdeas && state.caseInfo.titleIdeas.trim()) ||
      (draft.thumbnailText && state.caseInfo.thumbnailText.trim()) ||
      (draft.avoidExpressions && state.caseInfo.avoidExpressions.trim()) ||
      (draft.clientIntent && state.caseInfo.clientIntent.trim()) ||
      (draft.productionModeReason && state.caseInfo.modeDecisionReason.trim()) ||
      (draft.referenceVideoUrl && state.caseInfo.referenceVideoUrl.trim()) ||
      (draft.referenceChannelUrl && state.caseInfo.referenceChannelUrl.trim()) ||
      (draft.referenceChannelUrl && state.caseMemo.sampleReferenceChannelUrl.trim()) ||
      (draft.assumedTarget && state.caseMemo.assumedTarget.trim()) ||
      (draft.targetPain && state.caseMemo.targetPain.trim()) ||
      (draft.targetDesire && state.caseMemo.targetDesire.trim()) ||
      (draft.videoPromise && state.caseMemo.videoPromise.trim()) ||
      (draft.mainAppeal && state.caseMemo.mainAppeal.trim()) ||
      (draft.subAppeal && state.caseMemo.subAppeal.trim());

    if (
      hasExistingValues &&
      !window.confirm('ステップ1に既に入力されている項目があります。抽出した内容で上書きしますか？')
    ) {
      showJobCheckApplyMessage('反映をキャンセルしました。');
      return;
    }

    setState((current) => ({
      ...current,
      caseInfo: {
        ...current.caseInfo,
        caseName: draft.caseName || current.caseInfo.caseName,
        productionMode: draft.productionMode || current.caseInfo.productionMode,
        modeDecisionReason: draft.productionModeReason || current.caseInfo.modeDecisionReason,
        videoTheme: draft.videoTheme || current.caseInfo.videoTheme,
        titleIdeas: draft.titleIdeas || current.caseInfo.titleIdeas,
        thumbnailText: draft.thumbnailText || current.caseInfo.thumbnailText,
        avoidExpressions: draft.avoidExpressions || current.caseInfo.avoidExpressions,
        clientIntent: draft.clientIntent || current.caseInfo.clientIntent,
        referenceVideoUrl: draft.referenceVideoUrl || current.caseInfo.referenceVideoUrl,
        referenceChannelUrl: draft.referenceChannelUrl || current.caseInfo.referenceChannelUrl,
        target: draft.assumedTarget || current.caseInfo.target,
      },
      caseMemo: {
        ...current.caseMemo,
        assumedTarget: draft.assumedTarget || current.caseMemo.assumedTarget,
        targetPain: draft.targetPain || current.caseMemo.targetPain,
        targetDesire: draft.targetDesire || current.caseMemo.targetDesire,
        videoPromise: draft.videoPromise || current.caseMemo.videoPromise,
        mainAppeal: draft.mainAppeal || current.caseMemo.mainAppeal,
        subAppeal: draft.subAppeal || current.caseMemo.subAppeal,
        avoidAppeal: draft.avoidExpressions || current.caseMemo.avoidAppeal,
        sampleReferenceChannelUrl: draft.referenceChannelUrl || current.caseMemo.sampleReferenceChannelUrl,
      },
    }));

    showJobCheckApplyMessage(`ステップ1へ${entries.length}項目を反映しました。`);
    window.setTimeout(() => {
      document.getElementById('case-info')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }

  function showProjectMessage(message: string) {
    setProjectMessage(message);
    window.setTimeout(() => setProjectMessage(''), 1800);
  }

  function resetTransientWorkspace() {
    setPastedSearchWords('');
    setChatGptResponseText('');
    setExtractedSearchWords([]);
    setExtractMessage('');
    setThumbnailCandidateStatuses({});
    setQuickVideoUrl('');
    setQuickSearchWord('');
    setN8nQuery('');
    setN8nTopic('');
    setN8nCandidates([]);
    setN8nCandidateFilter('all');
    setN8nLoading(false);
    setN8nMessage('');
    setBulkCandidatePromptMessage('');
    setVideoDetailMessages({});
    setOpenCompetitorIds({});
    setAppealDraftMessage('');
    setThumbnailAnalysisMessages({});
    setSearchWordCopyMessages({});
  }

  function saveCurrentProject() {
    const name = projectName.trim();
    if (!name) {
      showProjectMessage('案件名を入力してから保存してください。');
      return;
    }

    const savedAt = new Date().toLocaleString('ja-JP');
    const id = currentProjectId || crypto.randomUUID();
    const project: SavedProject = {
      id,
      name,
      savedAt,
      data: state,
    };

    setProjects((current) => {
      const exists = current.some((item) => item.id === id);
      return exists
        ? current.map((item) => (item.id === id ? project : item))
        : [project, ...current];
    });
    setCurrentProjectId(id);
    setSelectedProjectId(id);
    showProjectMessage('保存しました。');
  }

  function loadSelectedProject() {
    const project = projects.find((item) => item.id === selectedProjectId);
    if (!project) {
      showProjectMessage('読み込む案件を選択してください。');
      return;
    }

    if (!window.confirm('現在の未保存内容が失われる可能性があります。この案件を読み込みますか？')) {
      return;
    }

    setState(project.data);
    resetTransientWorkspace();
    setCurrentProjectId(project.id);
    setProjectName(project.name);
    showProjectMessage('読み込みました。');
  }

  function startNewProject() {
    if (!window.confirm('現在の入力内容をクリアして新規案件を開始しますか？保存済み案件は削除されません。')) {
      return;
    }

    setState((current) => createFreshAppState(current));
    resetTransientWorkspace();
    setCurrentProjectId('');
    setSelectedProjectId('');
    setProjectName('');
    showProjectMessage('新規案件を開始しました。');
  }

  function deleteSelectedProject() {
    const project = projects.find((item) => item.id === selectedProjectId);
    if (!project) {
      showProjectMessage('削除する案件を選択してください。');
      return;
    }

    if (!window.confirm(`保存済み案件「${project.name}」を削除しますか？`)) return;

    setProjects((current) => current.filter((item) => item.id !== project.id));
    if (currentProjectId === project.id) {
      setState((current) => createFreshAppState(current));
      resetTransientWorkspace();
      setCurrentProjectId('');
      setProjectName('');
    }
    setSelectedProjectId('');
    showProjectMessage('削除しました。');
  }

  function clearCurrentProjectContent() {
    if (!window.confirm('現在の案件内容をすべてクリアしますか？保存済み案件は削除されません。')) return;

    setState((current) => createFreshAppState(current));
    resetTransientWorkspace();
    setCurrentProjectId('');
    setSelectedProjectId('');
    setProjectName('');
    showProjectMessage('現在の案件内容をクリアしました。');
  }

  function clearDeveloperMemo() {
    if (!window.confirm('開発メモ / 改善アイデアをクリアしますか？')) return;
    setDeveloperMemoText('');
  }

  function clearStep(step: number) {
    if (!window.confirm(`ステップ${step}の内容をクリアしますか？`)) return;

    if (step === 0) {
      setState((current) => ({ ...current, jobPostingText: '', jobCheckResultText: '' }));
    }
    if (step === 1) {
      setState((current) => ({ ...current, caseInfo: { ...emptyCaseInfo } }));
    }
    if (step === 2) {
      setState((current) => ({ ...current, caseMemo: { ...emptyCaseMemo } }));
      setAppealDraftMessage('');
    }
    if (step === 3) {
      setState((current) => ({ ...current, searchWordMemos: [] }));
      setPastedSearchWords('');
      setChatGptResponseText('');
      setExtractedSearchWords([]);
      setExtractMessage('');
      setSearchWordCopyMessages({});
    }
    if (step === 4) {
      setN8nCandidates([]);
      setN8nQuery('');
      setN8nTopic('');
      setN8nMessage('');
      setBulkCandidatePromptMessage('');
      setN8nCandidateFilter('all');
    }
    if (step === 5) {
      setState((current) => ({ ...current, competitors: [] }));
      setThumbnailCandidateStatuses({});
      setQuickVideoUrl('');
      setQuickSearchWord('');
      setVideoDetailMessages({});
      setOpenCompetitorIds({});
      setThumbnailAnalysisMessages({});
    }
    if (step === 6) {
      setState((current) => ({
        ...current,
        competitors: current.competitors.map((item) => ({
          ...item,
          objectiveScore: 0,
          intuition: 1,
          caseFit: 1,
          practiceValue: 1,
          lowAiLook: 1,
          patternStrength: 1,
          adoptionStatus: '保留',
        })),
      }));
    }
    if (step === 7) {
      setState((current) => ({
        ...current,
        caseMemo: { ...current.caseMemo, referenceThumbnailAnalysisResult: '' },
      }));
    }
    if (step === 8) {
      showProjectMessage(`ステップ${step}にはクリア対象の保存入力はありません。`);
      return;
    }
    if (step === 9) {
      setState((current) => ({
        ...current,
        caseMemo: {
          ...current.caseMemo,
          generatedImageCheckResult: '',
          photoshopElementBreakdownResult: '',
        },
      }));
    }

    showProjectMessage(`ステップ${step}をクリアしました。`);
  }

  function applyAppealDraftFromText(text: string, overwrite: boolean) {
    const sections = extractAppealResultSections(text);
    const getContent = (label: string) => {
      const content = sections.find((section) => section.label === label)?.content.trim() ?? '';
      return content === '未抽出' ? '' : content;
    };
    const memoUpdates: Partial<CaseMemo> = {
      assumedTarget: getContent('想定ターゲット'),
      targetPain: getContent('ターゲットの悩み'),
      targetDesire: getContent('ターゲットの欲望'),
      videoPromise: getContent('動画の約束'),
      mainAppeal: getContent('主訴求候補'),
      subAppeal: getContent('副訴求候補'),
    };
    const avoidExpressions = getContent('避けた方がよい表現');
    let appliedCount = 0;
    let skippedCount = 0;

    setState((current) => {
      const nextCaseMemo = { ...current.caseMemo };
      const nextCaseInfo = { ...current.caseInfo };

      Object.entries(memoUpdates).forEach(([key, value]) => {
        if (!value) return;
        const memoKey = key as keyof CaseMemo;
        if (overwrite || !String(nextCaseMemo[memoKey]).trim()) {
          nextCaseMemo[memoKey] = value;
          appliedCount += 1;
        } else {
          skippedCount += 1;
        }
      });

      if (avoidExpressions) {
        if (overwrite || !nextCaseInfo.avoidExpressions.trim()) {
          nextCaseInfo.avoidExpressions = avoidExpressions;
          appliedCount += 1;
        } else {
          skippedCount += 1;
        }
      }

      return {
        ...current,
        caseInfo: nextCaseInfo,
        caseMemo: nextCaseMemo,
      };
    });

    if (appliedCount === 0 && skippedCount === 0) {
      setAppealDraftMessage('反映できる項目が見つかりませんでした。抽出結果を確認してください。');
      return;
    }

    setAppealDraftMessage(
      overwrite
        ? `訴求整理結果から、本番入力欄へ${appliedCount}件を上書き反映しました。`
        : `訴求整理結果から、空欄の本番入力欄に${appliedCount}件の下書きを反映しました。${skippedCount > 0 ? '既に入力済みの項目は上書きしていません。' : '必要な部分だけ残して整えてください。'}`,
    );
  }

  function updateAppealAnalysisResult(value: string) {
    setState((current) => ({
      ...current,
      caseMemo: {
        ...current.caseMemo,
        appealAnalysisResult: value,
      },
    }));
    applyAppealDraftFromText(value, false);
  }

  function overwriteAppealDraftFromResult() {
    const confirmed = window.confirm('既存の本番入力欄を上書きします。よろしいですか？');
    if (!confirmed) return;
    applyAppealDraftFromText(state.caseMemo.appealAnalysisResult, true);
  }

  function applyIndividualThumbnailAnalysis(id: string, sourceText?: string) {
    const target = state.competitors.find((item) => item.id === id);
    if (!target) return;
    const extracted = extractIndividualAnalysis(sourceText ?? target.analysisResult);
    const extractedStringCount = [
      extracted.thumbnailText,
      extracted.mainAppeal,
      extracted.subAppeal,
      extracted.thumbnailType,
      extracted.textColorDecoration,
      extracted.clickReason,
      extracted.suspiciousElements,
      extracted.nonSuspiciousElements,
      extracted.imitateGoodPoints,
      extracted.imitateBadPoints,
      extracted.appealCompatibility,
      extracted.memo,
    ].filter((value) => value.trim()).length;
    const extractedScoreCount = [
      extracted.objectiveScore,
      extracted.intuition,
      extracted.caseFit,
      extracted.practiceValue,
      extracted.lowAiLook,
      extracted.patternStrength,
      extracted.adoptionStatus,
    ].filter((value) => value !== null && value !== '').length;

    setState((current) => ({
      ...current,
      competitors: current.competitors.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item };
        next.thumbnailText = extracted.thumbnailText;
        next.mainAppeal = extracted.mainAppeal;
        next.subAppeal = extracted.subAppeal;
        next.textColorDecoration = extracted.textColorDecoration;
        next.clickReason = extracted.clickReason;
        next.suspiciousElements = extracted.suspiciousElements;
        next.nonSuspiciousElements = extracted.nonSuspiciousElements;
        next.imitateGoodPoints = extracted.imitateGoodPoints;
        next.imitateBadPoints = extracted.imitateBadPoints;
        next.appealCompatibility = extracted.appealCompatibility;
        next.thumbnailTypeDetail = extracted.thumbnailTypeDetail;
        next.thumbnailType = thumbnailTypes.includes(extracted.thumbnailType as ThumbnailType)
          ? (extracted.thumbnailType as ThumbnailType)
          : 'その他';
        next.memo = extracted.memo;
        next.objectiveScore = extracted.objectiveScore ?? 0;
        next.intuition = extracted.intuition ?? 1;
        next.caseFit = extracted.caseFit ?? 1;
        next.practiceValue = extracted.practiceValue ?? 1;
        next.lowAiLook = extracted.lowAiLook ?? 1;
        next.patternStrength = extracted.patternStrength ?? 1;
        next.adoptionStatus = extracted.adoptionStatus || '保留';
        return next;
      }),
    }));

    setThumbnailAnalysisMessages((current) => ({
      ...current,
      [id]: `貼り付け内容で全項目を上書きしました。抽出できた本文項目は${extractedStringCount}件、評価点は${extractedScoreCount}件です。未抽出の項目は空欄または初期値に戻しました。`,
    }));
  }

  function updateN8nWebhookUrl(value: string) {
    setState((current) => ({
      ...current,
      n8nSettings: {
        ...current.n8nSettings,
        webhookUrl: value,
      },
    }));
  }

  function updateN8nVideoDetailWebhookUrl(value: string) {
    setState((current) => ({
      ...current,
      n8nSettings: {
        ...current.n8nSettings,
        videoDetailWebhookUrl: value,
      },
    }));
  }

  function updateSearchWordMemo<K extends keyof SearchWordMemo>(
    id: string,
    key: K,
    value: SearchWordMemo[K],
  ) {
    setState((current) => ({
      ...current,
      searchWordMemos: current.searchWordMemos.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  }

  async function copySearchWordMemo(id: string, word: string) {
    const copyText = word.trim();
    if (!copyText) {
      setSearchWordCopyMessages((current) => ({ ...current, [id]: '検索ワードが未入力です' }));
      window.setTimeout(
        () => setSearchWordCopyMessages((current) => ({ ...current, [id]: '' })),
        1500,
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(copyText);
      setSearchWordCopyMessages((current) => ({ ...current, [id]: 'コピーしました' }));
    } catch {
      setSearchWordCopyMessages((current) => ({ ...current, [id]: 'コピーに失敗しました' }));
    }

    window.setTimeout(
      () => setSearchWordCopyMessages((current) => ({ ...current, [id]: '' })),
      1500,
    );
  }

  function addSearchWordMemo() {
    setState((current) => ({
      ...current,
      searchWordMemos: [...current.searchWordMemos, createEmptySearchWordMemo()],
    }));
  }

  function addPastedSearchWords(value: string) {
    const items = value
      .split(/\r?\n/)
      .map((line) => {
        const [word = '', thumbnailAppeal = ''] = line.split('\t');
        return {
          word: word.trim(),
          thumbnailAppeal: thumbnailAppeal.trim(),
        };
      })
      .filter((item) => item.word);

    if (items.length === 0) return;

    setState((current) => ({
      ...current,
      searchWordMemos: [
        ...current.searchWordMemos,
        ...items.map((item) => ({
          ...createEmptySearchWordMemo(item.word),
          priority: 'A' as SearchPriority,
          researchCount: '10',
          thumbnailAppeal: item.thumbnailAppeal,
          memo: '',
          checked: false,
        })),
      ],
    }));
  }

  function deleteSearchWordMemo(id: string) {
    setState((current) => ({
      ...current,
      searchWordMemos: current.searchWordMemos.filter((item) => item.id !== id),
    }));
  }

  function extractFromChatGptResponse() {
    const extracted = extractSearchWordCandidates(chatGptResponseText);
    setExtractedSearchWords(extracted);
    setExtractMessage(
      extracted.length > 0
        ? `${extracted.length}件を抽出しました。内容を確認してから追加してください。`
        : '抽出できませんでした。ChatGPTの表形式または優先キーワード部分を貼り付けてください。',
    );
  }

  function clearChatGptResponse() {
    setChatGptResponseText('');
    setExtractedSearchWords([]);
    setExtractMessage('');
  }

  function addExtractedSearchWords() {
    const existingWords = new Set(
      state.searchWordMemos.map((item) => item.word.trim().toLowerCase()).filter(Boolean),
    );
    const newItems: SearchWordMemo[] = [];
    let skippedCount = 0;

    extractedSearchWords.forEach((item) => {
      const key = item.word.trim().toLowerCase();
      if (!key || existingWords.has(key)) {
        skippedCount += 1;
        return;
      }

      existingWords.add(key);
      newItems.push({
        ...createEmptySearchWordMemo(item.word),
        priority: item.priority,
        researchCount: '10',
        thumbnailAppeal: item.thumbnailAppeal,
        memo: item.intent,
        checked: false,
      });
    });

    if (newItems.length > 0) {
      setState((current) => ({
        ...current,
        searchWordMemos: [...current.searchWordMemos, ...newItems],
      }));
    }

    setExtractMessage(`追加${newItems.length}件、重複スキップ${skippedCount}件`);
  }

  async function fetchN8nCandidates() {
    const webhookUrl = state.n8nSettings.webhookUrl.trim();
    if (!webhookUrl) {
      setN8nCandidates([]);
      setN8nMessage('YouTube候補取得URLが未入力です');
      return;
    }
    if (!n8nQuery.trim()) {
      setN8nCandidates([]);
      setN8nMessage('検索ワードが未入力です');
      return;
    }

    setN8nCandidates([]);
    setN8nLoading(true);
    setN8nMessage('YouTube候補を取得中...');

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: n8nQuery.trim(),
          topic: n8nTopic.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data) || !data.every(isN8nYouTubeCandidate)) {
        setN8nCandidates([]);
        setN8nMessage('n8nから不正な形式のデータが返りました');
        return;
      }

      setN8nCandidates(data.map((candidate) => ({ ...candidate, quickJudge: '', quickMemo: '' })));
      setN8nMessage(`${data.length}件のYouTube候補を取得しました`);
    } catch {
      setN8nCandidates([]);
      setN8nMessage('YouTube候補の取得に失敗しました');
    } finally {
      setN8nLoading(false);
    }
  }

  function isCandidateAdded(candidate: N8nYouTubeCandidate): boolean {
    return state.competitors.some(
      (item) => item.videoId === candidate.videoId || item.videoUrl === candidate.videoUrl,
    );
  }

  function clearN8nCandidates() {
    setN8nCandidates([]);
    setN8nMessage('');
    setBulkCandidatePromptMessage('');
    setN8nLoading(false);
    setN8nCandidateFilter('all');
  }

  async function copyBulkCandidateReviewPrompt() {
    const selectedCandidates = [
      ...numberedFilteredN8nCandidates.filter(({ candidate }) => candidate.quickJudge === 'A'),
      ...numberedFilteredN8nCandidates.filter(({ candidate }) => candidate.quickJudge === 'B'),
    ].slice(0, 5);

    if (selectedCandidates.length === 0) {
      setBulkCandidatePromptMessage('AまたはBの候補がありません。');
      window.setTimeout(() => setBulkCandidatePromptMessage(''), 1500);
      return;
    }

    try {
      await navigator.clipboard.writeText(
        buildBulkCandidateReviewPrompt(state.caseInfo, state.caseMemo, selectedCandidates),
      );
      setBulkCandidatePromptMessage('一括判定プロンプトをコピーしました');
    } catch {
      setBulkCandidatePromptMessage('一括判定プロンプトのコピーに失敗しました');
    }

    window.setTimeout(() => setBulkCandidatePromptMessage(''), 1500);
  }

  function updateN8nCandidateQuickField(
    videoId: string,
    query: string,
    key: 'quickJudge' | 'quickMemo',
    value: QuickJudge | string,
  ) {
    setN8nCandidates((current) =>
      current.map((candidate) =>
        candidate.videoId === videoId && candidate.query === query
          ? { ...candidate, [key]: value }
          : candidate,
      ),
    );
  }

  function addN8nCandidateToCompetitors(candidate: N8nYouTubeCandidate) {
    if (isCandidateAdded(candidate)) {
      setN8nMessage('すでに追加済みです');
      return;
    }

    const competitor: CompetitorThumbnail = {
      ...createEmptyCompetitor(),
      quickJudge: candidate.quickJudge || '',
      quickMemo: candidate.quickMemo || '',
      searchWord: candidate.query,
      searchRank: candidate.searchRank === undefined ? '' : String(candidate.searchRank),
      researchDate: formatDateOnly(candidate.searchedAt) || new Date().toISOString().slice(0, 10),
      videoTitle: candidate.title,
      videoUrl: candidate.videoUrl,
      videoId: candidate.videoId,
      channelName: candidate.channelTitle,
      publishedAt: candidate.publishedAt,
      viewCount: String(candidate.viewCount ?? ''),
      likeCount: candidate.likeCount === undefined ? '' : String(candidate.likeCount),
      commentCount: candidate.commentCount === undefined ? '' : String(candidate.commentCount),
      duration: candidate.duration ?? '',
      durationSec: candidate.durationSec === undefined ? '' : String(candidate.durationSec),
      highQualityThumbnailUrl: candidate.thumbnail,
      adoptionStatus: '保留',
      intuition: 0,
      memo: '',
    };

    setState((current) => ({
      ...current,
      competitors: [...current.competitors, competitor],
    }));
    setOpenCompetitorIds((current) => ({ ...current, [competitor.id]: true }));
    setN8nMessage('競合サムネに追加しました');
  }

  function deleteExtractedSearchWord(indexToDelete: number) {
    setExtractedSearchWords((current) =>
      current.filter((_, index) => index !== indexToDelete),
    );
  }

  function updateCompetitor<K extends keyof CompetitorThumbnail>(
    id: string,
    key: K,
    value: CompetitorThumbnail[K],
  ) {
    setState((current) => ({
      ...current,
      competitors: current.competitors.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  }

  function addCompetitor() {
    const newCompetitor = {
      ...createEmptyCompetitor(),
      searchWord: n8nQuery.trim(),
    };

    setState((current) => ({
      ...current,
      competitors: [...current.competitors, newCompetitor],
    }));
    setOpenCompetitorIds({ [newCompetitor.id]: true });
  }

  function quickAddCompetitor() {
    if (!quickVideoUrl.trim()) return;
    const newCompetitor = {
      ...createEmptyCompetitor(),
      videoUrl: quickVideoUrl.trim(),
      searchWord: quickSearchWord.trim(),
    };

    setState((current) => ({
      ...current,
      competitors: [...current.competitors, newCompetitor],
    }));
    setOpenCompetitorIds({ [newCompetitor.id]: true });
    setQuickVideoUrl('');
    setQuickSearchWord('');
    window.setTimeout(() => {
      void generateThumbnailUrlsForCompetitor(newCompetitor.id, newCompetitor.videoUrl);
    }, 0);
  }

  function deleteCompetitor(id: string) {
    setState((current) => ({
      ...current,
      competitors: current.competitors.filter((item) => item.id !== id),
    }));
    setOpenCompetitorIds((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function toggleCompetitorOpen(id: string) {
    setOpenCompetitorIds((current) => ({ ...current, [id]: !current[id] }));
  }

  function closeCompetitorAndScroll(id: string) {
    setOpenCompetitorIds((current) => ({ ...current, [id]: false }));
    window.setTimeout(() => {
      document.getElementById(`competitor-${id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 0);
  }

  function openAllCompetitors() {
    setOpenCompetitorIds(
      Object.fromEntries(state.competitors.map((item) => [item.id, true])),
    );
  }

  function closeAllCompetitors() {
    setOpenCompetitorIds({});
  }

  async function generateThumbnailUrlsForCompetitor(id: string, videoUrl: string) {
    const videoId = extractYouTubeVideoId(videoUrl);

    if (!videoId) {
      setThumbnailCandidateStatuses((current) => ({ ...current, [id]: {} }));
      setState((current) => ({
        ...current,
        competitors: current.competitors.map((item) =>
          item.id === id
            ? {
                ...item,
                videoId: '',
                thumbnailUrlError: '動画IDを抽出できませんでした。YouTube動画URLを確認してください。',
              }
            : item,
        ),
      }));
      return;
    }

    const candidates = buildYouTubeThumbnailUrls(videoId);
    const checkingStatuses = Object.fromEntries(
      candidates.map((candidate) => [candidate.label, '確認中' as ThumbnailCandidateStatus]),
    );

    setThumbnailCandidateStatuses((current) => ({ ...current, [id]: checkingStatuses }));
    setState((current) => ({
      ...current,
      competitors: current.competitors.map((item) => {
        if (item.id !== id) return item;
        const [highQualityThumbnail] = buildYouTubeThumbnailUrls(videoId);
        return {
          ...item,
          videoId,
          highQualityThumbnailUrl: highQualityThumbnail?.url ?? item.highQualityThumbnailUrl,
          thumbnailUrlError: '',
        };
      }),
    }));

    const checkedStatuses: Record<string, ThumbnailCandidateStatus> = {};
    let firstExistingUrl = '';

    for (const candidate of candidates) {
      const exists = await checkImageExists(candidate.url);
      checkedStatuses[candidate.label] = exists ? '存在あり' : '存在なし';
      if (exists && !firstExistingUrl) {
        firstExistingUrl = candidate.url;
      }

      setThumbnailCandidateStatuses((current) => ({
        ...current,
        [id]: {
          ...checkingStatuses,
          ...checkedStatuses,
        },
      }));
    }

    setState((current) => ({
      ...current,
      competitors: current.competitors.map((item) =>
        item.id === id
          ? {
              ...item,
              highQualityThumbnailUrl:
                firstExistingUrl || buildYouTubeThumbnailUrls(videoId)[0]?.url || item.highQualityThumbnailUrl,
              thumbnailUrlError: firstExistingUrl
                ? ''
                : '自動確認できませんでした。候補URLを開いて確認してください。',
            }
          : item,
      ),
    }));
  }

  async function generateThumbnailUrlsFromVideoUrl(id: string) {
    const target = state.competitors.find((item) => item.id === id);
    if (!target) return;
    await generateThumbnailUrlsForCompetitor(id, target.videoUrl);
  }

  function applyThumbnailUrl(id: string, url: string) {
    updateCompetitor(id, 'highQualityThumbnailUrl', url);
  }

  async function fetchVideoDetailForCompetitor(id: string) {
    const target = state.competitors.find((item) => item.id === id);
    if (!target) return;

    const webhookUrl = state.n8nSettings.videoDetailWebhookUrl.trim();
    if (!target.videoUrl.trim()) {
      setVideoDetailMessages((current) => ({ ...current, [id]: '動画URLが未入力です' }));
      return;
    }
    if (!webhookUrl) {
      setVideoDetailMessages((current) => ({
        ...current,
        [id]: '動画詳細取得URLが未入力です',
      }));
      return;
    }

    setVideoDetailMessages((current) => ({ ...current, [id]: '動画詳細を取得中...' }));

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          videoUrl: target.videoUrl,
          query: target.searchWord || n8nQuery,
          topic: n8nTopic,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const normalizedDetail = normalizeN8nVideoDetailResponse(data, target.videoUrl);

      if (!normalizedDetail) {
        console.error('Invalid video-detail response', { videoUrl: target.videoUrl, data });
        setVideoDetailMessages((current) => ({
          ...current,
          [id]: `動画詳細の取得結果に動画IDまたは動画URLがありません：${target.videoUrl}`,
        }));
        return;
      }

      if (normalizedDetail.missingFields.length > 0) {
        console.error('Invalid video-detail response', {
          videoUrl: target.videoUrl,
          missingFields: normalizedDetail.missingFields,
          data,
        });
      }

      setState((current) => ({
        ...current,
        competitors: current.competitors.map((item) =>
          item.id === id
            ? {
                ...item,
                videoUrl: normalizedDetail.videoUrl || item.videoUrl,
                videoId: normalizedDetail.videoId || item.videoId,
                highQualityThumbnailUrl: normalizedDetail.thumbnail || item.highQualityThumbnailUrl,
                videoTitle: normalizedDetail.title || item.videoTitle,
                channelName: normalizedDetail.channelTitle || item.channelName,
                publishedAt: normalizedDetail.publishedAt || item.publishedAt,
                viewCount:
                  normalizedDetail.viewCount === undefined ? item.viewCount : String(normalizedDetail.viewCount),
                subscribers:
                  normalizedDetail.subscriberCount === undefined || normalizedDetail.subscriberCount === null
                    ? item.subscribers
                    : String(normalizedDetail.subscriberCount),
                likeCount:
                  normalizedDetail.likeCount === undefined ? item.likeCount : String(normalizedDetail.likeCount),
                commentCount:
                  normalizedDetail.commentCount === undefined
                    ? item.commentCount
                    : String(normalizedDetail.commentCount),
                duration: normalizedDetail.duration || item.duration,
                durationSec:
                  normalizedDetail.durationSec === undefined ? item.durationSec : String(normalizedDetail.durationSec),
                searchWord: normalizedDetail.query || item.searchWord,
                researchDate: formatDateOnly(normalizedDetail.searchedAt ?? '') || item.researchDate,
                thumbnailUrlError: '',
              }
            : item,
        ),
      }));

      const candidateStatuses = Object.fromEntries(
        buildYouTubeThumbnailUrls(normalizedDetail.videoId).map((candidate) => [
          candidate.label,
          candidate.url === normalizedDetail.thumbnail
            ? ('存在あり' as ThumbnailCandidateStatus)
            : ('未確認' as ThumbnailCandidateStatus),
        ]),
      );
      setThumbnailCandidateStatuses((current) => ({ ...current, [id]: candidateStatuses }));
      setVideoDetailMessages((current) => ({
        ...current,
        [id]:
          normalizedDetail.missingFields.length > 0
            ? '一部の項目が不足していますが、取得できる情報だけ反映しました。'
            : '動画詳細を取得しました',
      }));
    } catch {
      setVideoDetailMessages((current) => ({
        ...current,
        [id]: '動画詳細の取得に失敗しました',
      }));
    }
  }

  function handleNumberChange(
    event: ChangeEvent<HTMLInputElement>,
    id: string,
    key: keyof Pick<
      CompetitorThumbnail,
      'objectiveScore' | 'intuition' | 'caseFit' | 'practiceValue' | 'lowAiLook' | 'patternStrength'
    >,
  ) {
    updateCompetitor(id, key, Number(event.target.value));
  }

  function renderIndividualAnalysisPanel(item: CompetitorThumbnail) {
    const extractedAnalysis = extractIndividualAnalysis(item.analysisResult);
    return (
      <div className="individual-analysis-panel">
        <p className="section-purpose">
          サムネ画像を見ながら分析し、サムネ文字・主訴求・副訴求・評価点を埋めるための工程です。動画URLから詳細取得した後に使います。
        </p>
        {!item.highQualityThumbnailUrl && (
          <p className="attention-note">
            先に動画URLを入力して「動画URLから詳細取得」または「URLからサムネURL生成」を行うと、サムネ画像を見ながら分析できます。
          </p>
        )}
        {isSampleProductionMode(state.caseInfo.productionMode) && (
          <p className="attention-note">
            このモードでは、登録した動画のサムネを「そのまま真似する」のではなく、参考チャンネルらしさを分析するために使います。見るポイントは、文字の強さ、色、構図、情報量、視線誘導、ジャンル感です。作る時は、同じチャンネルにありそうな別案を目指してください。
          </p>
        )}
        <p className="section-purpose">
          まずこの分析プロンプトをコピーして、ChatGPTにサムネ画像と一緒に送ってください。返答を下の「個別サムネ分析結果」に貼り付けます。
        </p>
        <details>
          <summary>まずコピー：個別サムネ分析プロンプト</summary>
          <div className="guide-box compact-guide">
            <h3>使い方</h3>
            <ol>
              <li>サムネ画像をChatGPTに添付する、またはスクショを貼る</li>
              <li>この個別サムネ分析プロンプトをコピーして一緒に送る</li>
              <li>返答を「個別サムネ分析結果貼り付け欄」に貼る</li>
              <li>貼り付け内容で各項目が上書き反映される</li>
              <li>必要な部分だけ残して整える</li>
            </ol>
          </div>
          <p className="hint">ChatGPTに画像も一緒に添付してください。URLだけでは画像を見られない場合があります。</p>
          <div className="toolbar">
            {item.highQualityThumbnailUrl && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => openThumbnailUrl(item.highQualityThumbnailUrl)}
              >
                サムネ画像を開く
              </button>
            )}
            <CopyButton text={item.highQualityThumbnailUrl || ''} />
          </div>
          <PromptBox
            title="ChatGPTに投げる個別サムネ分析プロンプト"
            text={buildIndividualThumbnailPrompt(state.caseInfo, state.caseMemo, item)}
            onOpenChatGpt={openChatGptWorkChat}
          />
        </details>

        <p className="attention-note">
          ここには、個別サムネ分析プロンプトをChatGPTに投げた結果を貼り付けます。まだ分析していない場合は、先に上の「個別サムネ分析プロンプト」をコピーして使ってください。
        </p>
        <CollapsibleTextareaField
          label="個別サムネ分析結果貼り付け欄"
          help="個別サムネ分析プロンプトをChatGPTに貼り、返ってきた回答をここに貼ります。サムネ文字・主訴求・副訴求・評価点などを埋めるために使います。"
          value={item.analysisResult}
          onChange={(value) => {
            updateCompetitor(item.id, 'analysisResult', value);
            applyIndividualThumbnailAnalysis(item.id, value);
          }}
          placeholder="未入力"
          rows={8}
        />
        <p className="hint">
          文字数: {item.analysisResult.length.toLocaleString('ja-JP')}文字
          {item.analysisResult.trim() ? '' : ' / 未入力'}
        </p>
        {item.analysisResult.trim() && (
          <div className="extracted-analysis-stack">
            <div className="extracted-score-panel">
              <h3>抽出された評価点</h3>
              <dl>
                <div>
                  <dt>客観点</dt>
                  <dd>{extractedAnalysis.objectiveScore ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>自分の直感</dt>
                  <dd>{extractedAnalysis.intuition ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>案件適性</dt>
                  <dd>{extractedAnalysis.caseFit ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>再現練習価値</dt>
                  <dd>{extractedAnalysis.practiceValue ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>AIっぽさの少なさ</dt>
                  <dd>{extractedAnalysis.lowAiLook ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>型の強さ</dt>
                  <dd>{extractedAnalysis.patternStrength ?? '未抽出'}</dd>
                </div>
                <div>
                  <dt>分析に使う推奨</dt>
                  <dd>{extractedAnalysis.adoptionStatus || '未抽出'}</dd>
                </div>
              </dl>
            </div>
            <div className="extracted-score-panel">
              <h3>抽出された制作参考要素</h3>
              <dl>
                <div>
                  <dt>サムネの型</dt>
                  <dd>{extractedAnalysis.thumbnailTypeDetail || '未抽出'}</dd>
                </div>
                <div>
                  <dt>文字・配色・装飾</dt>
                  <dd>{extractedAnalysis.textColorDecoration || '未抽出'}</dd>
                </div>
                <div>
                  <dt>クリックされそうな理由</dt>
                  <dd>{extractedAnalysis.clickReason || '未抽出'}</dd>
                </div>
                <div>
                  <dt>怪しく見える要素</dt>
                  <dd>{extractedAnalysis.suspiciousElements || '未抽出'}</dd>
                </div>
                <div>
                  <dt>怪しく見えない要素</dt>
                  <dd>{extractedAnalysis.nonSuspiciousElements || '未抽出'}</dd>
                </div>
                <div>
                  <dt>真似してよい要素</dt>
                  <dd>{extractedAnalysis.imitateGoodPoints || '未抽出'}</dd>
                </div>
                <div>
                  <dt>真似しない方がよい要素</dt>
                  <dd>{extractedAnalysis.imitateBadPoints || '未抽出'}</dd>
                </div>
                <div>
                  <dt>本番訴求との相性</dt>
                  <dd>{extractedAnalysis.appealCompatibility || '未抽出'}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
        <div className="toolbar">
          <button type="button" onClick={() => applyIndividualThumbnailAnalysis(item.id)}>
            貼り付け内容で全項目を上書き
          </button>
          {thumbnailAnalysisMessages[item.id] && (
            <span className="n8n-message">{thumbnailAnalysisMessages[item.id]}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <main>
      <header className="app-header">
        <div>
          <p className="eyebrow">LocalStorage / MVP</p>
          <h1>サムネ競合分析・制作指示アプリ</h1>
        </div>
        <p className="save-note">保存キー: {STORAGE_KEY}</p>
      </header>

      <div className="purpose-card">
        <div>
          <h2>このアプリの目的</h2>
          <p>
            クライアント要望・制作対象動画の内容・競合サムネを整理し、クリックされやすく、怪しくないYouTubeサムネ制作指示を作ること。
          </p>
        </div>
        <p>
          YouTubeチャンネル全体を分析するアプリではなく、現時点ではサムネ制作に必要な範囲だけを整理します。便利機能を使うことが目的ではありません。最終目的は、良いサムネを作る判断材料を集め、制作指示に落とすことです。
        </p>
        <p className="flow-line">
          基本の作業フロー：案件チェック → 要望整理 → 制作対象動画の理解 → 競合検索 → 参考サムネ選別 → 競合分析 → 制作指示
        </p>
        <p className="hint">
          制作対象動画の内容がない案件では、要望整理 → 競合検索 → 参考サムネ選別 → 競合分析 → 制作指示で進めてOKです。
        </p>
      </div>

      <div className="project-manager">
        <div>
          <h2>案件データ管理</h2>
          <p className="field-help">
            現在の入力内容を案件ごとに保存・読み込みできます。保存済み案件は削除しない限り残ります。
          </p>
        </div>
        <label className="field">
          <span>案件名</span>
          <input
            value={projectName}
            onChange={(event) => setProjectName(event.target.value)}
            placeholder="例: クラウドワークス初案件サムネ"
          />
        </label>
        <div className="toolbar">
          <button type="button" onClick={saveCurrentProject}>
            現在の内容を保存
          </button>
          <button className="secondary-button" type="button" onClick={startNewProject}>
            新規案件を開始
          </button>
          <button className="secondary-button" type="button" onClick={clearCurrentProjectContent}>
            現在の案件内容をすべてクリア
          </button>
        </div>
        <div className="project-load-row">
          <label className="field">
            <span>保存済み案件</span>
            <select
              value={selectedProjectId}
              onChange={(event) => setSelectedProjectId(event.target.value)}
            >
              <option value="">選択してください</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}（{project.savedAt}）
                </option>
              ))}
            </select>
          </label>
          <div className="toolbar">
            <button type="button" onClick={loadSelectedProject}>
              読み込む
            </button>
            <button className="secondary-button" type="button" onClick={deleteSelectedProject}>
              削除
            </button>
          </div>
        </div>
        {projectMessage && <p className="hint">{projectMessage}</p>}
      </div>

      <div className="chatgpt-work-panel">
        <div>
          <h2>ChatGPT作業チャットURL</h2>
          <p className="field-help">
            サムネ案件用に使うChatGPTチャットのURLを保存しておくと、毎回チャットを探さずに開けます。ChatGPT側で専用チャットを作り、ピン留めしておくとさらに便利です。
          </p>
          <p className="hint">
            おすすめ運用：ChatGPT側で「サムネ案件サポート専用チャット」を作り、そのチャットURLをここに保存してください。別用途でChatGPTを使っていても、このボタンから専用チャットへ戻りやすくなります。
          </p>
        </div>
        <div className="chatgpt-work-controls">
          <label className="field">
            <span>URL</span>
            <input
              value={chatGptWorkUrl}
              onChange={(event) => setChatGptWorkUrl(event.target.value)}
              placeholder="https://chatgpt.com/c/xxxxxxxx"
            />
          </label>
          <button type="button" onClick={openChatGptWorkChat}>
            ChatGPT作業チャットを開く
          </button>
        </div>
      </div>

      <div className="backup-panel">
        <div>
          <h2>データバックアップ</h2>
          <p className="field-help">
            このアプリの案件データは基本的に使用中のブラウザに保存されます。別PC・スマホでは自動同期されないため、必要に応じてエクスポート/インポートしてください。
          </p>
          <p className="hint">
            クラウド公開する場合、アプリ自体のURLは開ける人が使えるため、機密情報の扱いには注意してください。
          </p>
        </div>
        <div className="toolbar">
          <button type="button" onClick={exportAllData}>
            全データをエクスポート
          </button>
          <label className="import-backup-button">
            データをインポート
            <input accept="application/json,.json" type="file" onChange={importAllData} />
          </label>
          {backupMessage && <span className="n8n-message">{backupMessage}</span>}
        </div>
      </div>

      <details className="developer-memo">
        <summary>開発メモ / 改善アイデア</summary>
        <div className="developer-memo-body">
          <p className="field-help">
            思いついた改善案・あとで実装したい機能・運用メモを残しておく場所です。
          </p>
          <CollapsibleTextareaField
            label="メモ"
            value={developerMemoText}
            onChange={setDeveloperMemoText}
            placeholder={'例：\n・参考チャンネル再現型の案件に対応する\n・案件チェック結果からステップ1へ反映する\n・参考チャンネルの伸びている動画を仮の制作対象にする'}
            rows={12}
          />
          <div className="toolbar">
            <button className="secondary-button" type="button" onClick={clearDeveloperMemo}>
              クリア
            </button>
            <span className="hint">
              文字数: {developerMemoText.length.toLocaleString('ja-JP')}文字
            </span>
          </div>
        </div>
      </details>

      <nav className="step-nav" aria-label="作業ステップ">
        <span>作業ステップ:</span>
        <a href="#job-check">0. 案件チェック</a>
        <a href="#case-info">1. 要望整理</a>
        <a href="#case-memo">2. 制作対象動画の理解</a>
        <a href="#search-word">3. 競合検索ワード</a>
        <a href="#youtube-candidates">4. 競合候補収集</a>
        <a href="#competitors">5. 参考サムネ選別</a>
        <a href="#evaluation">6. 評価確認</a>
        <a href="#analysis-prompt">7. 競合分析</a>
        <a href="#production-prompt">8. 制作指示</a>
        <a href="#generated-image-check">9. 生成画像チェック</a>
      </nav>

      <div className="floating-step-nav" aria-label="ページ内移動">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑ 上へ
        </button>
        <button type="button" onClick={scrollToPreviousStep}>
          ← 前
        </button>
        <button type="button" onClick={scrollToNextStep}>
          → 次
        </button>
      </div>

      <div className="workflow">
        <Section id="job-check" title="0. 案件チェック">
          <div className="section-purpose">
            この工程でやること：クラウドワークスなどの案件文を貼り付けて、応募前に案件概要・地雷リスク・制作要件・確認事項を整理します。応募する/しないを決める補助であり、最終判断は自分で行ってください。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(0)}>
              このステップをクリア
            </button>
          </div>
          <CollapsibleTextareaField
            label="案件文"
            help="クラウドワークスなどの案件文をそのまま貼り付けてください。"
            value={state.jobPostingText}
            onChange={(value) => setState((current) => ({ ...current, jobPostingText: value }))}
            placeholder="案件文をここに貼り付け"
            rows={10}
          />
          <p className="hint">
            文字数: {state.jobPostingText.length.toLocaleString('ja-JP')}文字
            {state.jobPostingText.trim() ? '' : ' / 未入力'}
          </p>
          <PromptBox
            title="案件チェックプロンプト"
            text={jobPostingCheckPrompt}
            onOpenChatGpt={openChatGptWorkChat}
          />
          <CollapsibleTextareaField
            label="案件チェック結果"
            help="案件チェックプロンプトをChatGPTに貼って返ってきた分析結果を、ここに貼り付けて保存してください。"
            value={state.jobCheckResultText}
            onChange={(value) => setState((current) => ({ ...current, jobCheckResultText: value }))}
            placeholder="案件チェック結果をここに貼り付け"
            rows={10}
          />
          <p className="hint">
            文字数: {state.jobCheckResultText.length.toLocaleString('ja-JP')}文字
            {state.jobCheckResultText.trim() ? '' : ' / 未入力'}
          </p>
          <div className="toolbar">
            <button type="button" onClick={applyJobCheckResultToStepOne}>
              ステップ1へ反映
            </button>
            <span className="hint">
              案件チェック結果の「ステップ1に入力できそうな情報」から、ステップ1の入力欄へ反映します。
            </span>
          </div>
          {jobCheckApplyMessage && <p className="attention-note">{jobCheckApplyMessage}</p>}
          <p className="hint">
            抽出できた内容は1. 要望整理の対応する入力欄へ反映できます。入力済みの項目がある場合は、上書き前に確認します。
          </p>
        </Section>

        <Section id="case-info" title="1. 案件情報 / 要望整理">
          <div className="section-purpose">
            この工程でやること：クライアントの要望、ターゲット、避けたい表現を整理します。ここで整理した内容が、分析プロンプト・制作プロンプトの土台になります。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(1)}>
              このステップをクリア
            </button>
          </div>
          <label className="field">
            <span>制作モード</span>
            <p className="field-help">
              具体的な動画が支給されている場合は本番動画制作モード、応募前のサンプルを作る場合は応募用サンプル制作モード、参考チャンネルの雰囲気に寄せる案件は参考チャンネル再現型モードを選んでください。
              迷った場合は、「何を作るための作業か」で選んでください。本番納品なら本番動画制作モード、応募時に見せるサンプルなら応募用サンプル制作モード、参考チャンネルの型を再現することが主目的なら参考チャンネル再現型モードです。
            </p>
            <p className="field-help">
              例：具体動画は未支給で、応募用に参考チャンネル風サンプルを作る場合は「応募用サンプル制作モード」を選び、ステップ2に参考チャンネルや仮の制作対象動画を入力します。
            </p>
            <select
              value={state.caseInfo.productionMode}
              onChange={(event) => updateCaseInfo('productionMode', event.target.value as ProductionMode)}
            >
              <option value="未設定">未設定</option>
              <option value="本番動画制作モード">本番動画制作モード</option>
              <option value="応募用サンプル制作モード">応募用サンプル制作モード</option>
              <option value="参考チャンネル再現型モード">参考チャンネル再現型モード</option>
            </select>
          </label>
          <label className="field">
            <span>制作モード判定理由</span>
            <p className="field-help">
              ステップ0の案件チェックで判定した、制作モードを選ぶ理由を残す専用欄です。クライアント意向とは分けて管理します。
            </p>
            <textarea
              value={state.caseInfo.modeDecisionReason}
              onChange={(event) => updateCaseInfo('modeDecisionReason', event.target.value)}
              placeholder="例：参考チャンネルURLが支給されており、参考チャンネル程度の品質が求められているため。主目的は応募用サンプルだが、制作方法としては参考チャンネル再現型が適している。"
              rows={4}
            />
            <div className="field-actions">
              <ClearFieldButton
                value={state.caseInfo.modeDecisionReason}
                onClear={() => updateCaseInfo('modeDecisionReason', '')}
              />
            </div>
          </label>
          <div className="attention-note">{productionModeDescription(state.caseInfo.productionMode)}</div>
          <div className="form-grid">
            {caseInfoFields.map((config) =>
              fieldBlock(config, state.caseInfo[config.key], (value) =>
                updateCaseInfo(config.key, value),
              ),
            )}
          </div>
        </Section>

        <Section id="case-memo" title="2. 制作対象動画の理解">
          <div className="section-purpose">
            この工程でやること：サムネを作る対象の動画、つまりクライアント動画の内容を理解します。動画URL・台本・文字起こし・構成案がある場合はここに入れます。主訴求・副訴求・サムネ文字候補を決める材料にします。
          </div>
          <div className="attention-note">{stepTwoModeDescription(state.caseInfo)}</div>
          <div className="guide-box compact-guide">
            {(() => {
              const checklist = stepTwoChecklist(state.caseInfo.productionMode);
              return (
                <>
                  <h3>{checklist.intro}</h3>
                  {checklist.priorityItems.length > 0 && (
                    <ul className="mode-checklist">
                      {checklist.priorityItems.map((item) => (
                        <li key={item}>✅ {item}</li>
                      ))}
                    </ul>
                  )}
                  {checklist.optionalItems && checklist.optionalItems.length > 0 && (
                    <>
                      <strong>{checklist.optionalIntro || 'あとで確認して入力：'}</strong>
                      <ul className="mode-checklist">
                        {checklist.optionalItems.map((item) => (
                          <li key={item}>◯ {item}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {checklist.emptyOkItems && checklist.emptyOkItems.length > 0 && (
                    <>
                      <strong>{checklist.emptyOkIntro || '今回は空欄でOK：'}</strong>
                      <ul className="mode-checklist subdued">
                        {checklist.emptyOkItems.map((item) => (
                          <li key={item}>- {item}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p className="hint">{checklist.note}</p>
                </>
              );
            })()}
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(2)}>
              このステップをクリア
            </button>
          </div>
          <div className="section-purpose">
            補足：クライアントから動画内容・台本・文字起こしが渡されていない場合は、この工程はスキップしてもOKです。その場合は「1. 要望整理」の動画テーマ・タイトル案・ターゲット・クライアント意向から、主訴求・副訴求を仮決めして進めます。
          </div>
          <div className="guide-box">
            <h3>今やること</h3>
            <ol>
              <li>YouTube動画URLを貼る</li>
              <li>元動画を開いて文字起こしをコピーする</li>
              <li>文字起こし本文を貼る</li>
              <li>主訴求候補生成プロンプトをコピーしてChatGPTに投げる</li>
              <li>良さそうな主訴求・副訴求を案件整理欄に戻す</li>
            </ol>
          </div>

          <div className="guide-box compact-guide">
            <h3>仮の制作対象</h3>
            <p>
              参考チャンネル再現型や応募用サンプル制作では、参考チャンネル内の伸びている動画を仮の制作対象として使います。実際の案件動画がまだ支給されていない場合は、ここに仮の対象動画情報を入力してください。
            </p>
            <div className="form-grid">
              {sampleTargetFields.map((config) => {
                const meta = stepTwoFieldMeta(state.caseInfo.productionMode, config.key);
                return (
                  <div key={String(config.key)} className="field-with-preview">
                    <label className="field">
                      <FieldLabelWithBadge label={config.label} badge={meta.badge} />
                      {meta.help && <p className="field-help">{meta.help}</p>}
                      {config.multiline ? (
                        <>
                          <textarea
                            value={state.caseMemo[config.key]}
                            onChange={(event) => updateCaseMemo(config.key, event.target.value)}
                            rows={4}
                          />
                          <div className="field-actions">
                            <ClearFieldButton
                              value={state.caseMemo[config.key]}
                              onClear={() => updateCaseMemo(config.key, '')}
                            />
                          </div>
                        </>
                      ) : (
                        <input
                          value={state.caseMemo[config.key]}
                          onChange={(event) => updateCaseMemo(config.key, event.target.value)}
                        />
                      )}
                    </label>
                    {['sampleVideoUrl', 'sampleReferenceChannelUrl'].includes(String(config.key)) && (
                      <UrlPreview title={`${config.label}リンク`} value={state.caseMemo[config.key]} />
                    )}
                    {config.key === 'sampleVideoUrl' && isSampleProductionMode(state.caseInfo.productionMode) && (
                      <p className="hint">
                        このURLをコピーして、ステップ5の「動画URLだけでクイック追加」に貼り付けてください。
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="transcript-panel">
            <label className="field">
              <FieldLabelWithBadge
                label="制作対象のYouTube動画URL"
                badge={stepTwoFieldMeta(state.caseInfo.productionMode, 'transcriptVideoUrl').badge}
              />
              <p className="field-help">サムネを作る対象の動画URLを貼ります。クライアントから動画URLが渡された場合に使います。動画URLがない場合は空欄でOKです。</p>
              {stepTwoFieldMeta(state.caseInfo.productionMode, 'transcriptVideoUrl').help && (
                <p className="field-help">{stepTwoFieldMeta(state.caseInfo.productionMode, 'transcriptVideoUrl').help}</p>
              )}
              <input
                value={state.caseMemo.transcriptVideoUrl}
                onChange={(event) => updateCaseMemo('transcriptVideoUrl', event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </label>
            <UrlPreview title="制作対象動画リンク" value={state.caseMemo.transcriptVideoUrl} />
            {getAnalysisVideoUrl(state.caseInfo, state.caseMemo) && (
              <button
                type="button"
                onClick={() => openThumbnailUrl(getAnalysisVideoUrl(state.caseInfo, state.caseMemo))}
              >
                今回分析に使う動画を開く
              </button>
            )}
            <p className="hint">
              今回分析に使う動画URL: {getAnalysisVideoUrl(state.caseInfo, state.caseMemo) || '未入力'}
            </p>
            <p className="hint">
              YouTubeの文字起こし・台本の入手方法：動画に字幕がある場合は、YouTubeの動画ページで説明欄を開き、「文字起こしを表示」または「Show transcript」から確認できます。文字起こしがない場合やコピーしにくい場合は、無理に全文を入れなくても構いません。応募用サンプル制作では、動画タイトル・既存サムネ・概要欄・動画冒頭数分から分かる内容をメモするだけでも進められます。
            </p>
            <CollapsibleTextareaField
              label={`制作対象動画の文字起こし・台本（${stepTwoFieldMeta(state.caseInfo.productionMode, 'youtubeTranscript').badge}）`}
              help={`クライアント動画の文字起こし、台本、構成案などを貼ります。ここから主訴求・副訴求・サムネ文字候補を洗い出します。応募用サンプル制作や参考チャンネル再現型では、全文がなくても、動画タイトル・概要・既存サムネから読み取れる内容のメモだけで進めてもOKです。${stepTwoFieldMeta(state.caseInfo.productionMode, 'youtubeTranscript').help ? ` ${stepTwoFieldMeta(state.caseInfo.productionMode, 'youtubeTranscript').help}` : ''}`}
              value={state.caseMemo.youtubeTranscript}
              onChange={(value) => updateCaseMemo('youtubeTranscript', value)}
              placeholder="未入力"
              rows={12}
              className="transcript-textarea"
            />
            <p className="hint">
              文字数: {state.caseMemo.youtubeTranscript.length.toLocaleString('ja-JP')}文字
              {state.caseMemo.youtubeTranscript.trim() ? '' : ' / 未入力'}
            </p>
            <p className="hint">
              制作対象動画の内容から、主訴求・副訴求・サムネ文字候補を洗い出すためのプロンプトです。
            </p>
            <p className="mode-pill">
              現在の訴求整理モード：
              {state.caseMemo.youtubeTranscript.trim()
                ? '台本あり・動画内容ベース'
                : '台本なし・案件情報から仮説作成'}
            </p>
            <PromptBox
              title="制作対象動画の訴求整理プロンプト"
              text={transcriptPrompt}
              onOpenChatGpt={openChatGptWorkChat}
            />
            <div className="guide-box compact-guide">
              <h3>使い方</h3>
              <ol>
                <li>このプロンプトをコピーしてChatGPTに貼る</li>
                <li>返答をコピーする</li>
                <li>下の「訴求整理結果貼り付け欄」に貼る</li>
                <li>主訴求・副訴求・サムネ文字候補を確認する</li>
                <li>良さそうなものを1. 要望整理へ反映する</li>
              </ol>
            </div>
            <CollapsibleTextareaField
              label="訴求整理結果貼り付け欄"
              help="「制作対象動画の訴求整理プロンプト」をChatGPTに貼って返ってきた回答を、ここに貼り付けます。主訴求・副訴求・サムネ文字候補・ターゲットの悩みなどを整理するために使います。"
              value={state.caseMemo.appealAnalysisResult}
              onChange={updateAppealAnalysisResult}
              placeholder="未入力"
              rows={10}
              className="transcript-textarea"
            />
            <p className="hint">
              文字数: {state.caseMemo.appealAnalysisResult.length.toLocaleString('ja-JP')}文字
              {state.caseMemo.appealAnalysisResult.trim() ? '' : ' / 未入力'}
            </p>
            <div className="toolbar">
              <button
                type="button"
                onClick={() => applyAppealDraftFromText(state.caseMemo.appealAnalysisResult, false)}
              >
                空欄に再反映
              </button>
              <button className="secondary-button" type="button" onClick={overwriteAppealDraftFromResult}>
                すべて上書き反映
              </button>
              {appealDraftMessage && <span className="n8n-message">{appealDraftMessage}</span>}
            </div>
            <div className="appeal-result-panel">
              <div>
                <h3>この返答から拾うべき項目</h3>
                <p className="hint">見出しをもとに簡易抽出しています。候補が複数ある場合は、良さそうなものを手で選んでください。</p>
              </div>
              <div className="appeal-result-grid">
                {appealResultSections.map((section) => (
                  <div className="appeal-result-item" key={section.label}>
                    <div className="appeal-result-item-header">
                      <strong>{section.label}</strong>
                      <CopyButton text={section.content} />
                    </div>
                    <pre>{section.content}</pre>
                  </div>
                ))}
              </div>
            </div>
            <div className="attention-note">
              上の抽出結果を見ながら、良さそうな内容を下の入力欄に戻してください。ここで入力した内容が、分析プロンプト・制作プロンプトの土台になります。
            </div>
            <p className="hint">
              ChatGPTで候補を出したら、良さそうなものを下の主訴求・副訴求欄へ戻して入力してください。
            </p>
            <a className="return-link" href="#case-info">1. 案件情報へ戻る</a>
          </div>

          {isSampleProductionMode(state.caseInfo.productionMode) && (
            <div className="attention-note">
              次はステップ5へ：このモードでは、ステップ3・ステップ4は必須ではありません。
              <br />
              仮の制作対象動画URLをコピーして、ステップ5の「動画URLだけでクイック追加」に貼り付けます。ステップ3・4は必要な場合だけ使えばOKです。
              <br />
              参考チャンネル内の動画を使う場合は、まずステップ5でその動画を登録してから、タイトル・サムネ特徴・訴求を整理すると進めやすいです。
              <br />
              最初は参考動画1本だけでもOKです。ただし丸パクリではなく、「同じチャンネルにありそうな別案」を作る意識で進めてください。余裕があれば、あとで参考チャンネル内の別動画を1〜2本追加して、文字の強さ・配色・構図の傾向を確認してください。
            </div>
          )}

          <div className="form-grid">
            {caseMemoFields.map((config) =>
              fieldBlock(config, state.caseMemo[config.key], (value) =>
                updateCaseMemo(config.key, value),
              ),
            )}
          </div>
        </Section>

        <Section id="search-word" title="3. 検索ワード管理 / 競合検索ワード">
          <div className="section-purpose">
            この工程でやること：YouTubeで似た動画・競合サムネを探すための検索ワードを決めます。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(3)}>
              このステップをクリア
            </button>
          </div>
          {isSampleProductionMode(state.caseInfo.productionMode) && (
            <div className="attention-note">
              この制作モードでは、ステップ3は必須ではありません。まずは参考チャンネル内の伸びている動画や、ステップ2で選んだ仮の制作対象動画を優先してください。検索ワードは、参考チャンネル以外の同ジャンルサムネを補助的に確認したい場合だけ使えばOKです。
              <br />
              参考チャンネル型の場合は、検索ワードで探す前に、参考チャンネル内の人気動画や、ステップ2で選んだ仮の制作対象動画を確認してください。
              <br />
              仮の制作対象動画URLをすでに選んでいる場合は、ステップ5へ進んで動画URLだけでクイック追加を使ってください。
            </div>
          )}
          {isProductionModeUnset && <div className="attention-note">{productionModeUnsetWarning()}</div>}
          {isSampleProductionMode(state.caseInfo.productionMode) && (
            <p className="field-help">
              補助用：このプロンプトは、追加で同ジャンルの参考サムネを探したい場合に使います。参考チャンネル内の動画だけで十分なら、ステップ3は飛ばしても大丈夫です。
            </p>
          )}
          <PromptBox
            title="検索ワード生成用プロンプト"
            text={searchPrompt}
            copyConfirmMessage={unsetProductionModeCopyConfirm}
            onOpenChatGpt={openChatGptWorkChat}
          />
          <div className="search-memo-panel">
            <div className="subsection-header">
              <div>
                <h3>実際に検索するワード</h3>
                <p className="hint">生成結果から使うワードを5〜10個ほど貼り付けて、手入力で調査状況を管理できます。</p>
              </div>
              <button type="button" onClick={addSearchWordMemo}>
                1件追加
              </button>
            </div>

            <div className="extract-panel">
              <CollapsibleTextareaField
                label="ChatGPT返答まるごと貼り付け欄"
                value={chatGptResponseText}
                onChange={setChatGptResponseText}
                placeholder={'| 分類 | 検索ワード | 狙い | 見たいサムネ訴求 | 優先度 |\n|---|---|---|---|---|\n| ど真ん中ワード | クラウドワークス 初心者 初案件 | 今回の動画テーマに最も近い競合を探す | 初案件までの道筋、安心感 | A |'}
                rows={8}
              />
              <div className="toolbar">
                <button type="button" onClick={extractFromChatGptResponse}>
                  検索ワード候補を自動抽出
                </button>
                <button className="secondary-button" type="button" onClick={clearChatGptResponse}>
                  クリア
                </button>
              </div>
              {extractMessage && <p className="extract-message">{extractMessage}</p>}

              {extractedSearchWords.length > 0 && (
                <div className="search-word-table-wrap">
                  <table className="search-word-table preview-table">
                    <thead>
                      <tr>
                        <th>検索ワード</th>
                        <th>優先度</th>
                        <th>見たいサムネ訴求</th>
                        <th>狙い、または選定理由</th>
                        <th>分類</th>
                        <th>順位</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {extractedSearchWords.map((item, index) => (
                        <tr key={`${item.word}-${index}`}>
                          <td>{item.word}</td>
                          <td>{item.priority}</td>
                          <td>{item.thumbnailAppeal}</td>
                          <td>{item.intent}</td>
                          <td>{item.category || '-'}</td>
                          <td>{item.rank || '-'}</td>
                          <td>
                            <button type="button" onClick={() => deleteExtractedSearchWord(index)}>
                              削除
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="toolbar">
                    <button type="button" onClick={addExtractedSearchWords}>
                      抽出結果を検索ワード管理に追加
                    </button>
                  </div>
                </div>
              )}
            </div>

            <label className="field">
              <span>検索ワードをまとめて貼り付け</span>
              <textarea
                value={pastedSearchWords}
                onChange={(event) => setPastedSearchWords(event.target.value)}
                placeholder={'クラウドワークス 初心者 初案件\t初心者でも初案件まで行ける安心感\n副業 始め方 初心者\n在宅ワーク 比較'}
                rows={5}
              />
              <div className="field-actions">
                <ClearFieldButton value={pastedSearchWords} onClear={() => setPastedSearchWords('')} />
              </div>
            </label>
            <div className="toolbar">
              <button
                type="button"
                onClick={() => {
                  addPastedSearchWords(pastedSearchWords);
                  setPastedSearchWords('');
                }}
              >
                貼り付けたワードを追加
              </button>
              <span>{state.searchWordMemos.length}件管理中</span>
            </div>

            <div className="search-word-table-wrap">
              <table className="search-word-table">
                <thead>
                  <tr>
                    <th>調査済み</th>
                    <th>検索ワード</th>
                    <th>優先度</th>
                    <th>調査件数</th>
                    <th>見たいサムネ訴求</th>
                    <th>調査メモ</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {state.searchWordMemos.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-cell">
                        まだ検索ワードがありません。
                      </td>
                    </tr>
                  )}
                  {state.searchWordMemos.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <input
                          aria-label="調査済みチェック"
                          checked={item.checked}
                          type="checkbox"
                          onChange={(event) =>
                            updateSearchWordMemo(item.id, 'checked', event.target.checked)
                          }
                        />
                      </td>
                      <td>
                        <div className="search-word-copy-cell">
                          <button
                            className="search-word-copy-text"
                            type="button"
                            onClick={() => void copySearchWordMemo(item.id, item.word)}
                            disabled={!item.word.trim()}
                            title="クリックで検索ワードをコピー"
                          >
                            {item.word.trim() || '検索ワード未入力'}
                          </button>
                          <div className="search-word-copy-controls">
                            <button
                              className="secondary-button"
                              type="button"
                              onClick={() => void copySearchWordMemo(item.id, item.word)}
                              disabled={!item.word.trim()}
                            >
                              {searchWordCopyMessages[item.id] === 'コピーしました' ? 'コピー済み' : 'コピー'}
                            </button>
                            {searchWordCopyMessages[item.id] && (
                              <span className="copy-status">{searchWordCopyMessages[item.id]}</span>
                            )}
                          </div>
                          <input
                            value={item.word}
                            onChange={(event) =>
                              updateSearchWordMemo(item.id, 'word', event.target.value)
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <select
                          value={item.priority}
                          onChange={(event) =>
                            updateSearchWordMemo(
                              item.id,
                              'priority',
                              event.target.value as SearchPriority,
                            )
                          }
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          value={item.researchCount}
                          onChange={(event) =>
                            updateSearchWordMemo(item.id, 'researchCount', event.target.value)
                          }
                        />
                      </td>
                      <td>
                        <textarea
                          className="thumbnail-appeal-input"
                          value={item.thumbnailAppeal}
                          onChange={(event) =>
                            updateSearchWordMemo(item.id, 'thumbnailAppeal', event.target.value)
                          }
                          rows={4}
                        />
                        <div className="field-actions compact-field-actions">
                          <ClearFieldButton
                            value={item.thumbnailAppeal}
                            onClear={() => updateSearchWordMemo(item.id, 'thumbnailAppeal', '')}
                          />
                        </div>
                      </td>
                      <td>
                        <textarea
                          value={item.memo}
                          onChange={(event) =>
                            updateSearchWordMemo(item.id, 'memo', event.target.value)
                          }
                          rows={2}
                        />
                        <div className="field-actions compact-field-actions">
                          <ClearFieldButton
                            value={item.memo}
                            onClear={() => updateSearchWordMemo(item.id, 'memo', '')}
                          />
                        </div>
                      </td>
                      <td>
                        <button type="button" onClick={() => deleteSearchWordMemo(item.id)}>
                          削除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Section>

        <Section id="youtube-candidates" title="4. YouTube候補取得 / 競合候補収集">
          <div className="section-purpose">
            この工程でやること：ここは競合サムネの候補を集める場所です。動画内容を深く読む場所ではありません。まずはサムネ画像・タイトル・再生回数・公開日・検索意図との一致を見て、参考になりそうなものを5. 参考サムネ選別に追加します。
          </div>
          {isSampleProductionMode(state.caseInfo.productionMode) && (
            <div className="attention-note">
              この制作モードでは、ステップ4は必須ではありません。
              <br />
              すでに参考チャンネルから仮の制作対象動画を選んでいる場合は、ステップ4で新しく競合候補を探さなくてもOKです。ステップ2の仮動画URLをコピーして、ステップ5の「動画URLだけでクイック追加」に貼り付けてください。
              <br />
              ステップ4は、参考チャンネル以外の同ジャンルサムネも追加で見たい場合だけ使えばOKです。
            </div>
          )}
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(4)}>
              このステップをクリア
            </button>
          </div>
          <div className="n8n-panel">
            <div className="form-grid">
              <label className="field">
                <span>検索ワード</span>
                <input
                  value={n8nQuery}
                  onChange={(event) => setN8nQuery(event.target.value)}
                  placeholder="クラウドワークス 初心者 初案件"
                />
              </label>
              <label className="field">
                <span>topic / 調査テーマ</span>
                <input
                  value={n8nTopic}
                  onChange={(event) => setN8nTopic(event.target.value)}
                  placeholder="クラウドワークス初心者"
                />
              </label>
              <label className="field full-span">
                <span>YouTube候補取得URL</span>
                <p className="field-help">検索ワードからYouTube動画候補をまとめて取得するためのURLです。</p>
                <input
                  value={state.n8nSettings.webhookUrl}
                  onChange={(event) => updateN8nWebhookUrl(event.target.value)}
                />
              </label>
              <label className="field full-span">
                <span>動画詳細取得URL</span>
                <p className="field-help">動画URLからタイトル・チャンネル名・再生数などを自動取得するためのURLです。</p>
                <input
                  value={state.n8nSettings.videoDetailWebhookUrl}
                  onChange={(event) => updateN8nVideoDetailWebhookUrl(event.target.value)}
                />
              </label>
            </div>
            <div className="toolbar">
              <button type="button" onClick={() => void fetchN8nCandidates()} disabled={n8nLoading}>
                YouTube候補を取得
              </button>
              <button className="secondary-button" type="button" onClick={clearN8nCandidates}>
                候補結果をクリア
              </button>
              {n8nMessage && <span className="n8n-message">{n8nMessage}</span>}
            </div>
          </div>

          {n8nCandidates.length > 0 && (
            <>
            <p className="hint">
              検索順位はYouTube検索取得時点の順位です。表示順とは異なる場合があります。一次判定は、候補を深掘りする前のざっくり選別です。A：個別分析する / B：保留 / C：見送り
            </p>
            <p className="hint">
              A/Bで迷う候補は、一覧スクショと一括判定プロンプトをChatGPTに送ると、深掘り候補をまとめて選別できます。
            </p>
            <div className="toolbar">
              <label className="field candidate-filter-field">
                <span>一次判定フィルター</span>
                <select
                  value={n8nCandidateFilter}
                  onChange={(event) => setN8nCandidateFilter(event.target.value as QuickJudge | 'all')}
                >
                  <option value="all">すべて</option>
                  <option value="A">Aのみ</option>
                  <option value="B">Bのみ</option>
                  <option value="C">Cのみ</option>
                  <option value="">未選択</option>
                </select>
              </label>
              <span className="hint">
                表示中: {filteredN8nCandidates.length} / {n8nCandidates.length}件
              </span>
              <button
                className="secondary-button"
                type="button"
                onClick={() => void copyBulkCandidateReviewPrompt()}
              >
                A/B候補の一括判定プロンプトをコピー
              </button>
              {bulkCandidatePromptMessage && (
                <span className="n8n-message">{bulkCandidatePromptMessage}</span>
              )}
            </div>
            <div className="n8n-candidate-grid">
              {numberedFilteredN8nCandidates.map(({ candidate, displayNumber }) => {
                const added = isCandidateAdded(candidate);
                const candidateViewsPerDay = getCandidateViewsPerDay(candidate);
                const candidateDuration = formatDuration(candidate.duration, candidate.durationSec);
                return (
                  <article
                    className={`n8n-candidate-card quick-judge-${candidate.quickJudge || 'none'}`}
                    key={`${candidate.videoId}-${candidate.query}`}
                  >
                    <img alt={candidate.title} src={candidate.thumbnail} />
                    <div className="n8n-candidate-body">
                      <div className="candidate-top-controls">
                        <div className="candidate-number-row">
                          <span className="candidate-number">候補 #{displayNumber}</span>
                          <span className={`quick-judge-badge quick-judge-${candidate.quickJudge || 'none'}`}>
                            {candidate.quickJudge || '未選択'}
                          </span>
                        </div>
                        <div className="quick-judge-buttons" aria-label="一次判定">
                          {[
                            { value: 'A', label: 'A 深掘り' },
                            { value: 'B', label: 'B 保留' },
                            { value: 'C', label: 'C 見送り' },
                          ].map((option) => (
                            <button
                              className={`quick-judge-button ${candidate.quickJudge === option.value ? 'is-active' : ''} quick-judge-${option.value}`}
                              key={option.value}
                              type="button"
                              onClick={() =>
                                updateN8nCandidateQuickField(
                                  candidate.videoId,
                                  candidate.query,
                                  'quickJudge',
                                  candidate.quickJudge === option.value ? '' : (option.value as QuickJudge),
                                )
                              }
                            >
                              {option.label}
                            </button>
                          ))}
                          <button
                            className={`quick-judge-button quick-judge-none ${candidate.quickJudge ? '' : 'is-active'}`}
                            type="button"
                            onClick={() =>
                              updateN8nCandidateQuickField(
                                candidate.videoId,
                                candidate.query,
                                'quickJudge',
                                '',
                              )
                            }
                          >
                            未選択
                          </button>
                        </div>
                        <label className="field candidate-quick-memo">
                          <span>一言メモ</span>
                          <input
                            value={candidate.quickMemo || ''}
                            onChange={(event) =>
                              updateN8nCandidateQuickField(
                                candidate.videoId,
                                candidate.query,
                                'quickMemo',
                                event.target.value,
                              )
                            }
                            placeholder="訴求は近いが少し怪しい / 型は良い / 数字は弱い / 文字が読みやすい など"
                          />
                        </label>
                      </div>
                      <div className="candidate-title-row">
                        <h3>{candidate.title}</h3>
                      </div>
                      <p className="hint">{candidate.channelTitle}</p>
                      <div className="candidate-metric-tags primary-metrics">
                        <span>再生 {formatCandidateNumber(candidate.viewCount)}</span>
                        <span>登録者比 {formatCandidateRatio(candidate)}</span>
                        <span>公開日 {formatDateOnly(candidate.publishedAt) || candidate.publishedAt || '未取得'}</span>
                        <span>
                          1日あたり {candidateViewsPerDay === null ? '計算不可' : formatNumber(candidateViewsPerDay)}
                        </span>
                      </div>
                      <div className="candidate-metric-tags">
                        <span>
                          登録者{' '}
                          {candidate.subscriberCount === undefined || candidate.subscriberCount === null
                            ? '未取得'
                            : formatNumber(candidate.subscriberCount)}
                        </span>
                        <span>いいね {formatCandidateNumber(candidate.likeCount)}</span>
                        <span>コメ {formatCandidateNumber(candidate.commentCount)}</span>
                        <span>時間 {candidateDuration}</span>
                      </div>
                      <dl>
                        <div>
                          <dt>検索順位</dt>
                          <dd>{candidate.searchRank ? `${candidate.searchRank}位` : '未取得'}</dd>
                        </div>
                        {candidate.searchSource && (
                          <div>
                            <dt>検索元</dt>
                            <dd>{candidate.searchSource}</dd>
                          </div>
                        )}
                        <div>
                          <dt>検索ワード</dt>
                          <dd>{candidate.query}</dd>
                        </div>
                        <div>
                          <dt>調査日</dt>
                          <dd>{formatDateOnly(candidate.searchedAt) || candidate.searchedAt}</dd>
                        </div>
                      </dl>
                      <a href={candidate.videoUrl} target="_blank" rel="noreferrer">
                        動画URLを開く
                      </a>
                      <div className="toolbar">
                        <button
                          type="button"
                          onClick={() => addN8nCandidateToCompetitors(candidate)}
                          disabled={added}
                        >
                          {added ? '追加済み' : '競合サムネに追加'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            </>
          )}
        </Section>

        <Section id="competitors" title="5. 競合サムネ登録 / 参考サムネ選別">
          <div className="section-purpose">
            この工程でやること：参考にしたい競合サムネを登録し、メモを書き、「分析に使う：使う」に設定します。ここで選んだものだけが分析プロンプト・制作プロンプトに反映されます。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(5)}>
              このステップをクリア
            </button>
          </div>
          <div className="section-purpose">
            競合サムネは、基本的にはサムネ画像・タイトル・再生数・公開日・検索意図との一致を見て選びます。競合動画の中身や文字起こし確認は、気になる動画やクライアント指定参考だけでOKです。
          </div>
          <div className="attention-note">
            メモを書くだけでは分析プロンプトに入りません。分析に使いたいサムネは「分析に使う：使う」にしてください。
          </div>
          <div className="guide-box compact-guide">
            <h3>次にやること</h3>
            <ol>
              <li>登録した動画のサムネ画像を確認する</li>
              <li>「個別サムネ分析プロンプト」をコピーする</li>
              <li>ChatGPTに、サムネ画像とプロンプトを一緒に送る</li>
              <li>返ってきた分析結果を、この下の「個別サムネ分析結果」に貼り付ける</li>
              <li>抽出・保存して、参考サムネ候補として使う</li>
            </ol>
            {isSampleProductionMode(state.caseInfo.productionMode) && (
              <p className="hint">
                応募用サンプルでは、まず仮の制作対象動画1本のサムネを分析すればOKです。参考チャンネルの雰囲気を掴むための分析なので、必要に応じてあとで別動画を1〜2本追加してください。
              </p>
            )}
          </div>
          <div className="quick-add-panel">
            <div className="subsection-header">
              <div>
                <h3>動画URLだけでクイック追加</h3>
                <p className="hint">動画URLを貼るだけで、動画IDとサムネURLを生成した競合サムネを追加できます。</p>
                {isSampleProductionMode(state.caseInfo.productionMode) && (
                  <p className="hint">
                    ステップ2で選んだ仮の制作対象動画URLをここに貼り付けると、動画詳細やサムネ情報を取得できます。応募用サンプルでは、まず仮動画を1本登録して、そのサムネの特徴を参考にすると進めやすいです。最初は参考動画1本だけでもOKです。ただし丸パクリではなく、「同じチャンネルにありそうな別案」を作る意識で進めてください。
                  </p>
                )}
              </div>
              <span>{state.competitors.length}件登録中</span>
            </div>
            <div className="quick-add-grid">
              <label className="field">
                <span>検索ワード</span>
                <input
                  value={quickSearchWord}
                  onChange={(event) => setQuickSearchWord(event.target.value)}
                  placeholder="例: クラウドワークス 初心者 初案件"
                />
              </label>
              <label className="field">
                <span>動画URL</span>
                <input
                  value={quickVideoUrl}
                  onChange={(event) => setQuickVideoUrl(event.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </label>
            </div>
            <div className="toolbar">
              <button type="button" onClick={quickAddCompetitor}>
                動画URLだけでクイック追加
              </button>
              <button type="button" onClick={addCompetitor}>
                空の競合サムネを追加
              </button>
              <button className="secondary-button" type="button" onClick={openAllCompetitors}>
                すべて開く
              </button>
              <button className="secondary-button" type="button" onClick={closeAllCompetitors}>
                すべて閉じる
              </button>
            </div>
          </div>

          <div className="competitor-list">
            {state.competitors.length === 0 && <p className="empty">まだ登録がありません。</p>}
            {state.competitors.map((item, index) => {
              const isOpen = Boolean(openCompetitorIds[item.id]);

              return (
                <article className="competitor-card" id={`competitor-${item.id}`} key={item.id}>
                  <div className="competitor-card-header">
                    <CompetitorOverview item={item} index={index} />
                    <div className="competitor-card-actions">
                      <button type="button" onClick={() => toggleCompetitorOpen(item.id)}>
                        {isOpen ? '詳細を閉じる' : '詳細を開く'}
                      </button>
                      <button type="button" onClick={() => deleteCompetitor(item.id)}>
                        削除
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <>
                      <div className="competitor-url-panel">
                  <div className="url-generate-row">
                    <label className="field">
                      <span>動画URL</span>
                      <input
                        value={item.videoUrl}
                        onChange={(event) => updateCompetitor(item.id, 'videoUrl', event.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                      />
                    </label>
                    <button type="button" onClick={() => generateThumbnailUrlsFromVideoUrl(item.id)}>
                      URLからサムネURL生成
                    </button>
                    <button type="button" onClick={() => void fetchVideoDetailForCompetitor(item.id)}>
                      動画URLから詳細取得
                    </button>
                  </div>
                  {videoDetailMessages[item.id] && (
                    <p className="n8n-message">{videoDetailMessages[item.id]}</p>
                  )}
                  {item.thumbnailUrlError && <p className="error-message">{item.thumbnailUrlError}</p>}
                  {(item.videoId || item.highQualityThumbnailUrl) && (
                    <div className="thumbnail-summary">
                      {item.highQualityThumbnailUrl && (
                        <img
                          alt="サムネ画像プレビュー"
                          src={item.highQualityThumbnailUrl}
                        />
                      )}
                      <div className="thumbnail-summary-meta">
                        <p><strong>動画ID</strong> {item.videoId || '未生成'}</p>
                        <p><strong>使用中のサムネ種別</strong> {item.videoId ? getThumbnailLabelFromUrl(item.videoId, item.highQualityThumbnailUrl) : '未選択'}</p>
                        <p><strong>使用中の高画質サムネURL</strong></p>
                        <a href={item.highQualityThumbnailUrl} target="_blank" rel="noreferrer">
                          <code>{item.highQualityThumbnailUrl}</code>
                        </a>
                      </div>
                    </div>
                  )}
                  <label className="field">
                    <span>高画質サムネURL</span>
                    <input
                      value={item.highQualityThumbnailUrl}
                      onChange={(event) =>
                        updateCompetitor(item.id, 'highQualityThumbnailUrl', event.target.value)
                      }
                    />
                  </label>
                  <details className="thumbnail-url-candidates">
                    <summary>サムネ候補を表示</summary>
                    {item.videoId ? (
                      <ul>
                        {buildYouTubeThumbnailUrls(item.videoId).map((candidate) => (
                          <li key={candidate.url}>
                            <div>
                              <strong>{candidate.label}</strong>
                              <a href={candidate.url} target="_blank" rel="noreferrer">
                                <code>{candidate.url}</code>
                              </a>
                              <span className="candidate-status">
                                {item.highQualityThumbnailUrl === candidate.url
                                  ? '使用中'
                                  : thumbnailCandidateStatuses[item.id]?.[candidate.label] ?? '未確認'}
                              </span>
                            </div>
                            <div className="thumbnail-candidate-actions">
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => openThumbnailUrl(candidate.url)}
                              >
                                開く
                              </button>
                              <button
                                className="secondary-button"
                                type="button"
                                onClick={() => applyThumbnailUrl(item.id, candidate.url)}
                              >
                                このURLを高画質サムネURL欄に入れる
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="hint">動画URLからサムネURLを生成すると候補を表示します。</p>
                    )}
                  </details>
                </div>
                {renderIndividualAnalysisPanel(item)}
                <div className="quick-judge-edit-panel">
                  <label className="field">
                    <span>一次判定</span>
                    <select
                      value={item.quickJudge}
                      onChange={(event) =>
                        updateCompetitor(item.id, 'quickJudge', event.target.value as QuickJudge)
                      }
                    >
                      <option value="">未選択</option>
                      <option value="A">A：深掘り</option>
                      <option value="B">B：保留</option>
                      <option value="C">C：見送り</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>一言メモ</span>
                    <textarea
                      value={item.quickMemo}
                      onChange={(event) => updateCompetitor(item.id, 'quickMemo', event.target.value)}
                      placeholder="訴求は近いが少し怪しい / 型は良い / 数字は弱い / 文字が読みやすい など"
                      rows={3}
                    />
                    <div className="field-actions">
                      <ClearFieldButton
                        value={item.quickMemo}
                        onClear={() => updateCompetitor(item.id, 'quickMemo', '')}
                      />
                    </div>
                  </label>
                </div>
                <div className="form-grid">
                  {competitorTextFields.map((config) =>
                    config.key === 'imitateGoodPoints' ? (
                      <label className="field" key={String(config.key)}>
                        <span>{config.label}</span>
                        <p className="field-help">
                          本番サムネ制作に取り入れたい構図・文字・配色・訴求・安心感などを書きます。
                        </p>
                        <textarea
                          value={item.imitateGoodPoints}
                          onChange={(event) =>
                            updateCompetitor(item.id, 'imitateGoodPoints', event.target.value)
                          }
                          rows={4}
                        />
                        <div className="field-actions">
                          <ClearFieldButton
                            value={item.imitateGoodPoints}
                            onClear={() => updateCompetitor(item.id, 'imitateGoodPoints', '')}
                          />
                        </div>
                      </label>
                    ) : config.key === 'imitateBadPoints' ? (
                      <label className="field" key={String(config.key)}>
                        <span>{config.label}</span>
                        <p className="field-help">
                          情報商材感・過剰な煽り・読みにくさ・案件とズレる表現など、避けたい要素を書きます。
                        </p>
                        <textarea
                          value={item.imitateBadPoints}
                          onChange={(event) =>
                            updateCompetitor(item.id, 'imitateBadPoints', event.target.value)
                          }
                          rows={4}
                        />
                        <div className="field-actions">
                          <ClearFieldButton
                            value={item.imitateBadPoints}
                            onClear={() => updateCompetitor(item.id, 'imitateBadPoints', '')}
                          />
                        </div>
                      </label>
                    ) : config.key === 'memo' ? (
                      <label className="field" key={String(config.key)}>
                        <span>{config.label}</span>
                        <p className="field-help">
                          このサムネを参考にしたい理由を書きます。必要なら「動画内容までは未確認」「クライアント指定参考」「中身も確認済み」なども書いてください。
                        </p>
                        <textarea
                          value={item.memo}
                          onChange={(event) => updateCompetitor(item.id, 'memo', event.target.value)}
                          rows={4}
                        />
                        <div className="field-actions">
                          <ClearFieldButton
                            value={item.memo}
                            onClear={() => updateCompetitor(item.id, 'memo', '')}
                          />
                        </div>
                      </label>
                    ) : (
                      fieldBlock(config, String(item[config.key]), (value) =>
                        updateCompetitor(item.id, config.key, value),
                      )
                    ),
                  )}
                  <label className="field full-span">
                    <span>サムネの型</span>
                    <p className="field-help">
                      個別サムネ分析で出た具体的な型名を入れます。参考サムネ分析・制作指示ではこの型名を優先します。
                    </p>
                    <textarea
                      value={item.thumbnailTypeDetail}
                      onChange={(event) =>
                        updateCompetitor(item.id, 'thumbnailTypeDetail', event.target.value)
                      }
                      rows={3}
                    />
                    <div className="field-actions">
                      <ClearFieldButton
                        value={item.thumbnailTypeDetail}
                        onClear={() => updateCompetitor(item.id, 'thumbnailTypeDetail', '')}
                      />
                    </div>
                  </label>
                </div>
                <ReferenceValuePanel item={item} />
                <div className="inline-evaluation-panel">
                  <h3>評価</h3>
                  <div className="rating-grid">
                    <label>
                      客観点 0〜100
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.objectiveScore}
                        onChange={(event) => handleNumberChange(event, item.id, 'objectiveScore')}
                      />
                    </label>
                    <label>
                      自分の直感 ★1〜5
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={item.intuition}
                        onChange={(event) => handleNumberChange(event, item.id, 'intuition')}
                      />
                    </label>
                    <label>
                      案件適性 ★1〜5
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={item.caseFit}
                        onChange={(event) => handleNumberChange(event, item.id, 'caseFit')}
                      />
                    </label>
                    <label>
                      再現練習価値 ★1〜5
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={item.practiceValue}
                        onChange={(event) => handleNumberChange(event, item.id, 'practiceValue')}
                      />
                    </label>
                    <label>
                      AIっぽさの少なさ ★1〜5
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={item.lowAiLook}
                        onChange={(event) => handleNumberChange(event, item.id, 'lowAiLook')}
                      />
                    </label>
                    <label>
                      型の強さ ★1〜5
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={item.patternStrength}
                        onChange={(event) => handleNumberChange(event, item.id, 'patternStrength')}
                      />
                    </label>
                    <label>
                      分析に使う
                      <select
                        value={item.adoptionStatus}
                        onChange={(event) =>
                          updateCompetitor(item.id, 'adoptionStatus', event.target.value as AdoptionStatus)
                        }
                      >
                        <option value="あり">使う</option>
                        <option value="保留">保留</option>
                        <option value="なし">使わない</option>
                      </select>
                    </label>
                  </div>
                </div>
                <div className="competitor-bottom-actions">
                  <button type="button" onClick={() => closeCompetitorAndScroll(item.id)}>
                    詳細を閉じる
                  </button>
                </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </Section>

        <Section id="evaluation" title="6. 評価一覧 / 評価確認">
          <div className="section-purpose">
            この工程でやること：登録した競合サムネの参考価値を確認します。再生数、公開日、登録者比などから参考にする優先度を見ます。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(6)}>
              このステップをクリア
            </button>
          </div>
          <div className="evaluation-list">
            {state.competitors.length === 0 && <p className="empty">競合サムネを追加すると評価できます。</p>}
            {state.competitors.map((item, index) => (
              <div className="evaluation-card" key={item.id}>
                <h3>
                  #{index + 1} {item.videoTitle || '未入力の競合サムネ'}
                </h3>
                <div className="rating-grid">
                  <label>
                    客観点 0〜100
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={item.objectiveScore}
                      onChange={(event) => handleNumberChange(event, item.id, 'objectiveScore')}
                    />
                  </label>
                  <label>
                    自分の直感 ★1〜5
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={item.intuition}
                      onChange={(event) => handleNumberChange(event, item.id, 'intuition')}
                    />
                  </label>
                  <label>
                    案件適性 ★1〜5
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={item.caseFit}
                      onChange={(event) => handleNumberChange(event, item.id, 'caseFit')}
                    />
                  </label>
                  <label>
                    再現練習価値 ★1〜5
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={item.practiceValue}
                      onChange={(event) => handleNumberChange(event, item.id, 'practiceValue')}
                    />
                  </label>
                  <label>
                    AIっぽさの少なさ ★1〜5
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={item.lowAiLook}
                      onChange={(event) => handleNumberChange(event, item.id, 'lowAiLook')}
                    />
                  </label>
                  <label>
                    型の強さ ★1〜5
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={item.patternStrength}
                      onChange={(event) => handleNumberChange(event, item.id, 'patternStrength')}
                    />
                  </label>
                  <label>
                    分析に使う
                    <select
                      value={item.adoptionStatus}
                      onChange={(event) =>
                        updateCompetitor(item.id, 'adoptionStatus', event.target.value as AdoptionStatus)
                      }
                    >
                      <option value="あり">使う</option>
                      <option value="保留">保留</option>
                      <option value="なし">使わない</option>
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="analysis-prompt" title="7. 分析プロンプト / 競合分析">
          <div className="section-purpose">
            この工程でやること：案件情報・動画内容・競合サムネ・自分のメモをChatGPTに渡して、クリックされる理由や真似すべき要素を分析します。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(7)}>
              このステップをクリア
            </button>
          </div>
          <p className="hint">{titleModeDisplay}</p>
          {adoptedCompetitors.length === 0 && (
            <div className="attention-note">
              まだ分析に使う競合サムネがありません。5. 参考サムネ選別で、分析したいサムネを「分析に使う：使う」にしてください。
            </div>
          )}
          <p className="hint">「分析に使う：使う」のサムネだけを使用します。現在 {adoptedCompetitors.length} 件です。</p>
          <PromptBox
            title="参考サムネ分析プロンプト"
            text={analysisPrompt}
            onOpenChatGpt={openChatGptWorkChat}
          />
          <CollapsibleTextareaField
            label="参考サムネ分析結果"
            help="参考サムネ分析プロンプトをChatGPTに貼って返ってきた回答をここに貼ります。ステップ8の画像生成プロンプト作成で最優先の材料として使います。"
            value={state.caseMemo.referenceThumbnailAnalysisResult}
            onChange={(value) => updateCaseMemo('referenceThumbnailAnalysisResult', value)}
            placeholder="未入力"
            rows={10}
          />
          <p className="hint">
            文字数: {state.caseMemo.referenceThumbnailAnalysisResult.length.toLocaleString('ja-JP')}文字
            {state.caseMemo.referenceThumbnailAnalysisResult.trim() ? '' : ' / 未入力'}
          </p>
        </Section>

        <Section id="production-prompt" title="8. 制作プロンプト / 制作指示">
          <div className="section-purpose">
            この工程でやること：分析結果をもとに、画像生成に使うための詳細プロンプトと、直接投げる短縮プロンプトを作ります。Photoshopの細かい修正判断は、9. 生成画像チェックで行います。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(8)}>
              このステップをクリア
            </button>
          </div>
          <p className="hint">{titleModeDisplay}</p>
          {isProductionModeUnset && <div className="attention-note">{productionModeUnsetWarning()}</div>}
          <div className="prompt-stack">
            <div>
              <p className="field-help">
                通常はこのプロンプトを画像生成AIやCodexの画像生成作業に使います。標準案として一番無難な本命案です。長い詳細材料プロンプトではなく、まずはこちらを使ってください。
              </p>
              <PromptBox
                title="まず使う：画像生成AIに直接投げる完成プロンプト（標準案：本命・バランス型）"
                text={shortImagePrompt}
                copyConfirmMessage={unsetProductionModeCopyConfirm}
                onOpenChatGpt={openChatGptWorkChat}
              />
            </div>
            <div>
              <p className="field-help">
                A案：クリック感・注意喚起を強める案です。B案：安心感・信頼感を強める案です。C案：参考チャンネル再現度を強める案です。構図は固定せず、案件ジャンルと参考サムネ分析に合わせます。
              </p>
              <PromptBox
                title="画像生成AI用 A案：クリック感・注意喚起"
                text={imagePromptVariantA}
                copyConfirmMessage={unsetProductionModeCopyConfirm}
                onOpenChatGpt={openChatGptWorkChat}
              />
              <PromptBox
                title="画像生成AI用 B案：安心感・信頼感"
                text={imagePromptVariantB}
                copyConfirmMessage={unsetProductionModeCopyConfirm}
                onOpenChatGpt={openChatGptWorkChat}
              />
              <PromptBox
                title="画像生成AI用 C案：参考チャンネル再現度"
                text={imagePromptVariantC}
                copyConfirmMessage={unsetProductionModeCopyConfirm}
                onOpenChatGpt={openChatGptWorkChat}
              />
            </div>
            <details className="advanced-prompt-details">
              <summary>上級者向け：詳細材料プロンプト（通常は閉じてOK）</summary>
              <p className="field-help">
                通常は「画像生成AIに直接投げる完成プロンプト」または標準案/A/B/C案を使ってください。この詳細材料プロンプトは、分析情報をまとめて確認したい場合や、別のAIに制作方針を再整理させたい場合だけ使います。長いため、普段は閉じたままでOKです。
              </p>
              <PromptBox
                title="詳細材料プロンプト（通常は閉じてOK）"
                text={imagePrompt}
                copyConfirmMessage={unsetProductionModeCopyConfirm}
                onOpenChatGpt={openChatGptWorkChat}
              />
            </details>
          </div>
        </Section>

        <Section id="generated-image-check" title="9. 生成画像チェック">
          <div className="section-purpose">
            この工程でやること：生成されたサムネ画像をChatGPTに添付して確認してもらい、Photoshopで仕上げる前に構図・訴求・視認性・怪しさ・修正優先度を確認します。
          </div>
          <div className="section-toolbar">
            <button className="secondary-button" type="button" onClick={() => clearStep(9)}>
              このステップをクリア
            </button>
          </div>
          <p className="hint">{titleModeDisplay}</p>
          {isProductionModeUnset && <div className="attention-note">{productionModeUnsetWarning()}</div>}
          <p className="field-help">
            生成画像を添付して使う前提のプロンプトです。細かい日本語文字はPhotoshopで直す前提にしつつ、サムネとして使える土台かを厳しめに確認できます。
          </p>
          <PromptBox
            title="生成画像チェック用プロンプト"
            text={generatedImageCheckPrompt}
            copyConfirmMessage={unsetProductionModeCopyConfirm}
            onOpenChatGpt={openChatGptWorkChat}
          />
          <CollapsibleTextareaField
            label="生成画像チェック結果"
            help="生成画像チェック用プロンプトをChatGPTに貼って返ってきた回答をここに貼ります。Photoshop支援アプリへ渡す要素分解の材料として使います。"
            value={state.caseMemo.generatedImageCheckResult}
            onChange={(value) => updateCaseMemo('generatedImageCheckResult', value)}
            placeholder="未入力"
            rows={10}
          />
          <p className="hint">
            文字数: {state.caseMemo.generatedImageCheckResult.length.toLocaleString('ja-JP')}文字
            {state.caseMemo.generatedImageCheckResult.trim() ? '' : ' / 未入力'}
          </p>
          <div className="guide-box compact-guide">
            <h3>Photoshop支援アプリへ渡す要素分解</h3>
            <p>
              ステップ9の生成画像チェック結果をもとに、Photoshop支援アプリへ渡すための要素分解を作ります。生成画像をそのまま再現するのではなく、文字・比較表・図解・人物補正・背景整理など、Photoshopで仕上げる前提の材料に分解します。
            </p>
            {!state.caseMemo.generatedImageCheckResult.trim() && (
              <p className="attention-note">
                ステップ9の生成画像チェック結果が未入力です。先に生成画像チェック結果を貼り付けると、より正確なPhotoshop要素分解ができます。ステップ7・8の情報だけでも仮の要素分解は作成できます。
              </p>
            )}
            <div className="toolbar">
              <button
                type="button"
                onClick={() => {
                  const breakdown = buildPhotoshopElementBreakdownResult(
                    state.caseInfo,
                    state.caseMemo,
                  );
                  updateCaseMemo('photoshopElementBreakdownResult', breakdown);
                }}
              >
                要素分解を作成
              </button>
            </div>
          </div>
          <CollapsibleTextareaField
            label="Photoshop支援アプリへ渡す要素分解結果"
            help="作成した要素分解を確認・編集してから、Photoshop支援アプリへ貼り付けてください。"
            value={state.caseMemo.photoshopElementBreakdownResult}
            onChange={(value) => updateCaseMemo('photoshopElementBreakdownResult', value)}
            placeholder="未入力"
            rows={16}
          />
          <div className="toolbar">
            <CopyButton text={state.caseMemo.photoshopElementBreakdownResult} />
            <span className="hint">
              文字数: {state.caseMemo.photoshopElementBreakdownResult.length.toLocaleString('ja-JP')}文字
              {state.caseMemo.photoshopElementBreakdownResult.trim() ? '' : ' / 未入力'}
            </span>
          </div>
        </Section>
      </div>
    </main>
  );
}
