export const dict = {
  zh: {
    title: '会话用量',
    main: '主代理',
    sub: '子代理',
    model: '模型',
    input: '输入',
    output: '输出',
    total: '合计',
    share: '占比',
    none: '暂无用量记录',
    loading: '正在读取用量…',
    partial: '部分用量缺失，仅统计已记录的数据',
    failed: '暂时无法读取会话用量，正在重试',
    stale: '正在重试，当前显示上次读取的用量',
    unit: () => ' Token',
    unknown: '未知模型',
    unknownProvider: '未知服务商',
  },
  en: {
    title: 'Session usage',
    main: 'Main agent',
    sub: 'Subagents',
    model: 'Model',
    input: 'Input',
    output: 'Output',
    total: 'Total',
    share: 'Share',
    none: 'No usage recorded',
    loading: 'Reading usage…',
    partial: 'Some usage is missing. Only recorded tokens are shown.',
    failed: 'Session usage unavailable. Retrying…',
    stale: 'Retrying. Showing the last recorded usage.',
    unit: (n: number): string => (n === 1 ? ' token' : ' tokens'),
    unknown: 'Unknown model',
    unknownProvider: 'Unknown provider',
  },
}

export function messages(locale: string) {
  return /^zh(?:-|$)/i.test(locale) ? dict.zh : dict.en
}
