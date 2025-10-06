import { mockDeep } from 'vitest-mock-extended';
import { getHttpUrl, getRemoteUrlWithToken, parseGitUrl } from './url';
import { hostRules } from '~test/util';

vi.mock('../host-rules', () => mockDeep());

describe('util/git/url', () => {
  describe('parseGitUrl', () => {
    it('supports ports', () => {
      expect(parseGitUrl('https://gitlab.com:8443/')).toEqual({
        filepath: '',
        filepathtype: '',
        full_name: '',
        git_suffix: false,
        hash: '',
        host: 'gitlab.com:8443',
        href: 'https://gitlab.com:8443',
        name: '',
        organization: '',
        owner: '',
        parse_failed: false,
        password: '',
        pathname: '/',
        port: '8443',
        protocol: 'https',
        protocols: ['https'],
        query: {},
        ref: '',
        repo_path: '',
        resource: 'gitlab.com',
        search: '',
        source: 'gitlab.com',
        toString: expect.toBeFunction(),
        token: '',
        user: '',
      });
    });

    it('handles hostname git replacement correctly', () => {
      // Test URL that might have hostname issues with .git suffix
      const result = parseGitUrl('https://git.example.com/owner/repo.git');
      expect(result.name).toBe('repo');
      expect(result.owner).toBe('owner');
      expect(result.git_suffix).toBe(true);
      expect(result.full_name).toBe('owner/repo');
    });

    it('handles decodeURIComponent for names and owners', () => {
      // Test URL with encoded characters
      const result = parseGitUrl(
        'https://git.example.com/my%20owner/my%20repo.git',
      );
      expect(result.name).toBe('my repo');
      expect(result.owner).toBe('my owner');
      expect(result.git_suffix).toBe(true);
      expect(result.full_name).toBe('my owner/my repo');
    });

    it('demonstrates the fix for hostname git replacement', () => {
      // This test demonstrates what the fix accomplishes

      // Test case 1: Regular git URL with .git suffix
      const regularUrl = parseGitUrl('https://github.com/owner/repo.git');
      expect(regularUrl.name).toBe('repo');
      expect(regularUrl.owner).toBe('owner');
      expect(regularUrl.git_suffix).toBe(true);
      expect(regularUrl.full_name).toBe('owner/repo');

      // Test case 2: URL with encoded characters (what the fix improves)
      const encodedUrl = parseGitUrl(
        'https://git.company.com/team%20name/project%20repo.git',
      );
      expect(encodedUrl.name).toBe('project repo'); // ✅ AFTER FIX: Properly decoded
      expect(encodedUrl.owner).toBe('team name'); // ✅ AFTER FIX: Properly decoded
      expect(encodedUrl.git_suffix).toBe(true);
      expect(encodedUrl.full_name).toBe('team name/project repo');

      // Test case 3: Complex hostname with path
      const complexUrl = parseGitUrl(
        'https://git.internal.com/group/subgroup/my-project.git',
      );
      expect(complexUrl.name).toBe('my-project');
      expect(complexUrl.owner).toBe('group/subgroup');
      expect(complexUrl.git_suffix).toBe(true);
      expect(complexUrl.full_name).toBe('group/subgroup/my-project');

      // Test case 4: URL without .git suffix
      const noGitSuffix = parseGitUrl('https://gitlab.com/owner/repo');
      expect(noGitSuffix.name).toBe('repo');
      expect(noGitSuffix.owner).toBe('owner');
      expect(noGitSuffix.git_suffix).toBe(false); // ✅ AFTER FIX: Correctly detects no .git
      expect(noGitSuffix.full_name).toBe('owner/repo');
    });
  });

  describe('getHttpUrl()', () => {
    it('returns https url for git url', () => {
      expect(getHttpUrl('git://foo.bar/')).toBe('https://foo.bar/');
    });

    it('returns https url for https url', () => {
      expect(getHttpUrl('https://foo.bar/')).toBe('https://foo.bar/');
    });

    it('returns http url for http url', () => {
      expect(getHttpUrl('http://foo.bar/')).toBe('http://foo.bar/');
    });

    it('returns http url for ssh url with port', () => {
      expect(
        getHttpUrl(
          'ssh://git@gitlab.example.com:22222/typo3-extensions/poll-pro.git',
        ),
      ).toBe('https://gitlab.example.com/typo3-extensions/poll-pro.git');
    });

    it('returns gitlab url with token', () => {
      expect(getHttpUrl('http://gitlab.com/', 'token')).toBe(
        'http://gitlab-ci-token:token@gitlab.com/',
      );
      expect(getHttpUrl('http://gitlab.com/', 'gitlab-ci-token:token')).toBe(
        'http://gitlab-ci-token:token@gitlab.com/',
      );
      expect(
        getHttpUrl('http://gitlab.com:8443/', 'gitlab-ci-token:token'),
      ).toBe('http://gitlab-ci-token:token@gitlab.com:8443/');
      expect(getHttpUrl('git@gitlab.com:some/repo', 'token')).toBe(
        'https://gitlab-ci-token:token@gitlab.com/some/repo',
      );
    });

    it('returns github url with token', () => {
      expect(getHttpUrl('http://github.com/', 'token')).toBe(
        'http://x-access-token:token@github.com/',
      );
      expect(getHttpUrl('http://github.com/', 'x-access-token:token')).toBe(
        'http://x-access-token:token@github.com/',
      );
      expect(
        getHttpUrl('http://github.com:8443/', 'x-access-token:token'),
      ).toBe('http://x-access-token:token@github.com:8443/');
      expect(getHttpUrl('git@github.com:some/repo', 'token')).toBe(
        'https://x-access-token:token@github.com/some/repo',
      );
    });

    it('returns bitbucket-server url', () => {
      expect(getHttpUrl('http://git.mycompany.com/scm/proj/repo.git')).toBe(
        'http://git.mycompany.com/scm/proj/repo.git',
      );
      hostRules.hostType.mockReturnValueOnce('bitbucket-server');
      expect(getHttpUrl('ssh://git@git.mycompany.com:7999/proj/repo.git')).toBe(
        'https://git.mycompany.com/scm/proj/repo.git',
      );
    });

    it('removes username/password from URL', () => {
      expect(getHttpUrl('https://user:password@foo.bar/someOrg/someRepo')).toBe(
        'https://foo.bar/someOrg/someRepo',
      );
    });

    it('replaces username/password with given token', () => {
      expect(
        getHttpUrl(
          'https://user:password@foo.bar/someOrg/someRepo',
          'another-user:a-secret-pwd',
        ),
      ).toBe('https://another-user:a-secret-pwd@foo.bar/someOrg/someRepo');
    });
  });

  describe('getRemoteUrlWithToken()', () => {
    it('returns original url if no host rule is found', () => {
      expect(getRemoteUrlWithToken('https://foo.bar/')).toBe(
        'https://foo.bar/',
      );
    });

    it('transforms an ssh git url to https for the purpose of finding hostRules', () => {
      getRemoteUrlWithToken('git@foo.bar:some/repo');
      expect(hostRules.find).toHaveBeenLastCalledWith(
        expect.objectContaining({
          url: 'https://foo.bar/some/repo',
        }),
      );
    });

    it('does not transform urls that are not parseable as git urls', () => {
      getRemoteUrlWithToken('abcdefg');
      expect(hostRules.find).toHaveBeenLastCalledWith(
        expect.objectContaining({
          url: 'abcdefg',
        }),
      );
    });

    it('returns http url with token', () => {
      hostRules.find.mockReturnValueOnce({ token: 'token' });
      expect(getRemoteUrlWithToken('http://foo.bar/')).toBe(
        'http://token@foo.bar/',
      );
    });

    it('returns https url with token', () => {
      hostRules.find.mockReturnValueOnce({ token: 'token' });
      expect(getRemoteUrlWithToken('https://foo.bar/')).toBe(
        'https://token@foo.bar/',
      );
    });

    it('returns https url with token for non-http protocols', () => {
      hostRules.find.mockReturnValueOnce({ token: 'token' });
      expect(getRemoteUrlWithToken('ssh://foo.bar/')).toBe(
        'https://token@foo.bar/',
      );
    });

    it('returns https url with encoded token', () => {
      hostRules.find.mockReturnValueOnce({ token: 't#ken' });
      expect(getRemoteUrlWithToken('https://foo.bar/')).toBe(
        'https://t%23ken@foo.bar/',
      );
    });

    it('returns http url with username and password', () => {
      hostRules.find.mockReturnValueOnce({
        username: 'user',
        password: 'pass',
      });
      expect(getRemoteUrlWithToken('http://foo.bar/')).toBe(
        'http://user:pass@foo.bar/',
      );
    });

    it('returns https url with username and password', () => {
      hostRules.find.mockReturnValueOnce({
        username: 'user',
        password: 'pass',
      });
      expect(getRemoteUrlWithToken('https://foo.bar/')).toBe(
        'https://user:pass@foo.bar/',
      );
    });

    it('returns https url with username and password for non-http protocols', () => {
      hostRules.find.mockReturnValueOnce({
        username: 'user',
        password: 'pass',
      });
      expect(getRemoteUrlWithToken('ssh://foo.bar/')).toBe(
        'https://user:pass@foo.bar/',
      );
    });

    it('returns https url with encoded username and password', () => {
      hostRules.find.mockReturnValueOnce({
        username: 'u$er',
        password: 'p@ss',
      });
      expect(getRemoteUrlWithToken('https://foo.bar/')).toBe(
        'https://u%24er:p%40ss@foo.bar/',
      );
    });

    it('returns https url with encoded gitlab token', () => {
      hostRules.find.mockReturnValueOnce({
        token: 'token',
      });
      expect(getRemoteUrlWithToken('ssh://gitlab.com/some/repo.git')).toBe(
        'https://gitlab-ci-token:token@gitlab.com/some/repo.git',
      );
    });

    it('returns https url for ssh url with encoded github token', () => {
      hostRules.find.mockReturnValueOnce({
        token: 'token',
      });
      expect(getRemoteUrlWithToken('ssh://github.com/some/repo.git')).toBe(
        'https://x-access-token:token@github.com/some/repo.git',
      );
    });
  });
});
