/**
 * Manual ATS (Applicant Tracking System) Scorer
 * No external API — pure rule-based scoring engine.
 *
 * Scoring breakdown (100 pts total):
 *   Required skills match  → 55 pts
 *   Nice-to-have skills    → 10 pts
 *   Experience level       → 15 pts
 *   Resume keyword density → 20 pts
 */

const ALIASES = {
  'js':'javascript','ts':'typescript',
  'node':'nodejs','node.js':'nodejs',
  'react.js':'react','reactjs':'react',
  'vue.js':'vue','vuejs':'vue',
  'next.js':'nextjs','nextjs':'nextjs',
  'express.js':'express','expressjs':'express',
  'mongo':'mongodb',
  'postgres':'postgresql','pg':'postgresql',
  'k8s':'kubernetes',
  'gql':'graphql',
  'py':'python',
  'ml':'machine learning',
  'tf':'tensorflow',
  'aws':'amazon web services',
  'gcp':'google cloud',
  'ci/cd':'cicd','ci cd':'cicd',
  'rest api':'rest','restful':'rest',
  'scss':'css','sass':'css',
};

const normalise = (s) => {
  const clean = s.toLowerCase().trim().replace(/[.\-+]/g,'').replace(/\s+/g,' ');
  return ALIASES[clean] || clean;
};

const skillSimilarity = (a, b) => {
  const na = normalise(a), nb = normalise(b);
  if (na === nb) return 1.0;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  const ta = new Set(na.split(' ')), tb = new Set(nb.split(' '));
  const overlap = [...ta].filter(t => tb.has(t)).length;
  if (overlap > 0) return 0.6 * (overlap / Math.max(ta.size, tb.size));
  return 0;
};

const matchSkills = (userSkills = [], requiredSkills = []) => {
  if (!requiredSkills.length) return { matched: [], unmatched: [], score: 1 };
  const matched = [], unmatched = [];
  for (const req of requiredSkills) {
    const best = userSkills.reduce(
      (acc, us) => { const sim = skillSimilarity(us, req); return sim > acc.sim ? { sim } : acc; },
      { sim: 0 }
    );
    (best.sim >= 0.6 ? matched : unmatched).push(req);
  }
  return { matched, unmatched, score: matched.length / requiredSkills.length };
};

const LEVELS = ['entry','mid','senior'];
const experienceScore = (userLevel, jobLevel) => {
  if (!userLevel || !jobLevel) return 9;
  const diff = Math.abs(LEVELS.indexOf(userLevel) - LEVELS.indexOf(jobLevel));
  return diff === 0 ? 15 : diff === 1 ? 9 : 3;
};

const keywordDensityScore = (text = '', skills = []) => {
  if (!skills.length) return 20;
  const haystack = text.toLowerCase();
  const hits = skills.filter(s => haystack.includes(normalise(s)) || haystack.includes(s.toLowerCase())).length;
  return Math.round((hits / skills.length) * 20);
};

const buildRecommendation = (score, matched, unmatched, niceMatched) => {
  if (score >= 80) return `Strong candidate — matches ${matched.length}/${matched.length+unmatched.length} required skills${niceMatched.length?` plus ${niceMatched.length} bonus`:''}.  Recommend proceeding to interview.`;
  if (score >= 60) return `Good match with minor gaps.${unmatched.length?` Missing: ${unmatched.slice(0,2).join(', ')}${unmatched.length>2?` +${unmatched.length-2} more`:''}.`:''} Consider a screening call.`;
  if (score >= 40) return `Partial match — covers ${matched.length}/${matched.length+unmatched.length} required skills.${unmatched.length?` Key gaps: ${unmatched.slice(0,3).join(', ')}.`:''} Suitable if candidate can upskill quickly.`;
  return `Low match — significant skill gaps (${unmatched.slice(0,3).join(', ')}${unmatched.length>3?` and ${unmatched.length-3} more`:''}).  Not recommended for this role at this time.`;
};

/**
 * Score an applicant against a job posting.
 * Returns { score, verdict, strengths, gaps, recommendation, breakdown }
 */
const scoreApplicant = (applicant, job, resumeSummary = '', coverLetter = '') => {
  const userSkills = applicant.skills || [];
  const reqSkills  = job.requiredSkills  || [];
  const niceSkills = job.niceToHaveSkills || [];

  const req  = matchSkills(userSkills, reqSkills);
  const nice = matchSkills(userSkills, niceSkills);

  const reqPoints  = Math.round(req.score * 55);
  const nicePoints = niceSkills.length ? Math.round(nice.score * 10) : 10;
  const expPoints  = experienceScore(applicant.experienceLevel, job.experienceLevel);
  const kwPoints   = keywordDensityScore(
    [resumeSummary, coverLetter, applicant.resumeHeadline || '', userSkills.join(' ')].join(' '),
    reqSkills
  );

  const score = Math.min(100, reqPoints + nicePoints + expPoints + kwPoints);
  const verdict = score>=80?'Strong Match':score>=60?'Good Match':score>=40?'Partial Match':'Weak Match';

  const strengths = [
    ...req.matched.map(s=>`Has required skill: ${s}`),
    ...nice.matched.map(s=>`Has nice-to-have: ${s}`),
  ].slice(0,5);
  if (!strengths.length) strengths.push('Application received — manual review recommended');

  const gaps = req.unmatched.map(s=>`Missing required skill: ${s}`).slice(0,5);
  const recommendation = buildRecommendation(score, req.matched, req.unmatched, nice.matched);

  const breakdown = {
    requiredSkills:  { points:reqPoints,  max:55, detail:`${req.matched.length}/${reqSkills.length} matched` },
    niceToHave:      { points:nicePoints, max:10, detail:`${nice.matched.length}/${niceSkills.length||0} matched` },
    experienceLevel: { points:expPoints,  max:15, detail:`Job needs ${job.experienceLevel||'any'}` },
    keywordDensity:  { points:kwPoints,   max:20, detail:'Keywords found in resume text' },
  };

  return { score, verdict, strengths, gaps, recommendation, breakdown };
};

/**
 * Score a job's relevance for a given user.
 * Returns { score, reason }
 */
const scoreJobForUser = (user, job) => {
  const userSkills = user.skills || [];
  const reqSkills  = job.requiredSkills  || [];
  const niceSkills = job.niceToHaveSkills || [];

  const req  = matchSkills(userSkills, reqSkills);
  const nice = matchSkills(userSkills, niceSkills);

  const reqPoints  = Math.round(req.score * 65);
  const nicePoints = niceSkills.length ? Math.round(nice.score * 15) : 15;
  const kwPoints   = keywordDensityScore(
    [user.resumeHeadline||'', userSkills.join(' ')].join(' '),
    reqSkills
  );

  const score = Math.min(100, reqPoints + nicePoints + kwPoints);

  const reason = req.matched.length === 0
    ? `Your skills don't overlap with required stack (${reqSkills.slice(0,3).join(', ')})`
    : req.unmatched.length === 0
      ? `You match all ${req.matched.length} required skill(s)${nice.matched.length?` plus ${nice.matched.length} bonus`:''}`
      : `You match ${req.matched.length}/${reqSkills.length} required skills — gap: ${req.unmatched.slice(0,2).join(', ')}`;

  return { score, reason };
};

module.exports = { scoreApplicant, scoreJobForUser };
