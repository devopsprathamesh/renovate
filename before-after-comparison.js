#!/usr/bin/env node

/**
 * Before vs After Comparison for Git URL Parse Fix
 *
 * This script simulates what the behavior would be before and after the fix
 * by showing the specific improvements made to the parsing logic.
 */

const gitUrlParse = require('git-url-parse');

console.log('🔍 Before vs After: Git URL Parse Fix Comparison\n');
console.log('='.repeat(70));

// Simulate "before" behavior by manually showing what would happen without the fix
function simulateBeforeFix(url) {
  // This simulates what would happen without decodeURIComponent and proper git_suffix detection
  const parsed = gitUrlParse(url);

  // Simulate the old behavior where decodeURIComponent wasn't used
  const pathname = parsed.pathname || parsed.href;
  const rawName = pathname.replace(/(^\/)|(\/$)/g, '').replace(/\.git$/, '');
  const rawOwner = parsed.user;

  return {
    name: rawName, // Would NOT be decoded
    owner: rawOwner, // Would NOT be decoded
    git_suffix: /\.git$/.test(parsed.href), // Would check full href instead of pathname
    full_name: rawOwner ? `${rawOwner}/${rawName}` : rawName,
  };
}

const testCases = [
  {
    name: 'URL with encoded spaces',
    url: 'https://git.company.com/team%20name/project%20repo.git',
    issue: 'URL-encoded characters not being decoded properly',
  },
  {
    name: 'Complex repository path',
    url: 'https://gitlab.example.com/group/subgroup/my-project.git',
    issue: 'Nested paths and git suffix detection',
  },
  {
    name: 'Special characters in names',
    url: 'https://git.example.com/user%40company/my%2Dproject.git',
    issue: 'Special characters like @ and - not decoded',
  },
  {
    name: 'URL without git suffix',
    url: 'https://github.com/owner/repo',
    issue: 'Git suffix detection accuracy',
  },
];

testCases.forEach((testCase, index) => {
  console.log(`\n${index + 1}. ${testCase.name}`);
  console.log(`   URL: ${testCase.url}`);
  console.log(`   Issue: ${testCase.issue}`);
  console.log('   ' + '-'.repeat(60));

  // Simulate before fix
  console.log('   ❌ BEFORE FIX (simulated):');
  const beforeResult = simulateBeforeFix(testCase.url);
  console.log(`      name: "${beforeResult.name}"`);
  console.log(`      owner: "${beforeResult.owner}"`);
  console.log(`      git_suffix: ${beforeResult.git_suffix}`);
  console.log(`      full_name: "${beforeResult.full_name}"`);

  // Show after fix (actual current behavior)
  console.log('\n   ✅ AFTER FIX (your fix):');
  const afterResult = gitUrlParse(testCase.url);
  console.log(`      name: "${afterResult.name}"`);
  console.log(`      owner: "${afterResult.owner}"`);
  console.log(`      git_suffix: ${afterResult.git_suffix}`);
  console.log(`      full_name: "${afterResult.full_name}"`);

  // Highlight the improvements
  console.log('\n   🎯 IMPROVEMENTS:');
  if (beforeResult.name !== afterResult.name) {
    console.log(
      `      ✨ Name: "${beforeResult.name}" → "${afterResult.name}" (decoded)`,
    );
  }
  if (beforeResult.owner !== afterResult.owner) {
    console.log(
      `      ✨ Owner: "${beforeResult.owner}" → "${afterResult.owner}" (decoded)`,
    );
  }
  if (beforeResult.git_suffix !== afterResult.git_suffix) {
    console.log(
      `      ✨ Git suffix: ${beforeResult.git_suffix} → ${afterResult.git_suffix} (accurate)`,
    );
  }
  if (beforeResult.full_name !== afterResult.full_name) {
    console.log(
      `      ✨ Full name: "${beforeResult.full_name}" → "${afterResult.full_name}" (improved)`,
    );
  }

  console.log('\n' + '='.repeat(70));
});

console.log('\n🚀 Summary of Key Fixes:\n');
console.log('1. 🔧 Added decodeURIComponent() for name and owner fields');
console.log(
  '   - Properly decodes URL-encoded characters like %20 (space), %40 (@), etc.',
);
console.log('');
console.log('2. 🔧 Improved git_suffix detection');
console.log(
  '   - Now uses pathname instead of full href for more accurate detection',
);
console.log('');
console.log('3. 🔧 Better fallback handling');
console.log(
  '   - Uses (urlInfo.pathname || urlInfo.href) for more reliable parsing',
);
console.log('');
console.log('4. 🔧 Added repo_path property');
console.log(
  '   - Provides full repository path context before owner/name split',
);
console.log('');
console.log(
  '✅ All these improvements ensure Renovate can correctly handle diverse',
);
console.log(
  '   Git repository URLs, especially those with special characters or',
);
console.log('   complex hosting configurations.');
