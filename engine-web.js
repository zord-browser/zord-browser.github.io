// A website may only read sources that allow it. Bing, Brave, MDN and Marginalia do not, and arXiv is unproven, so they are
// left to the apps, and every page of results offers the same search on Google.
Engine.SOURCES.clips = { ...Engine.SOURCES.dailymotion, main: false };
Object.assign(Engine.KINDS, { all: ['searx', 'wiki', 'hacker', 'clips'], news: ['hacker'], videos: ['dailymotion', 'peertube'], talk: ['stack', 'hacker'], code: ['github', 'stack', 'npm'], study: ['crossref', 'wiki', 'books'] });
{ const f = Engine.sourcesFor; Engine.sourcesFor = (k, q, o) => f(k, q, o).filter(i => i !== 'mdn'); }
