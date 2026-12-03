import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../database/prisma.service.js';
import { AuthService } from './auth.service.js';

function makeService() {
  const jwtService = { sign: vi.fn().mockReturnValue('signed-token') };
  const service = new AuthService(
    {} as PrismaService,
    jwtService as unknown as JwtService
  );
  return { service, jwtService };
}

describe('AuthService.issueAccessToken', () => {
  it('signs a token with the current id, username and session', () => {
    const { service, jwtService } = makeService();

    expect(
      service.issueAccessToken({ id: 1, username: 'new_name' }, 'browser-a')
    ).toBe('signed-token');
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 1,
      username: 'new_name',
      sid: 'browser-a',
    });
  });

  it('starts a new session when none is given', () => {
    const { service, jwtService } = makeService();

    service.issueAccessToken({ id: 1, username: 'alice' });
    service.issueAccessToken({ id: 1, username: 'alice' });

    const [first, second] = jwtService.sign.mock.calls.map(
      ([payload]) => (payload as { sid: string }).sid
    );
    expect(first).toEqual(expect.any(String));
    expect(first).not.toBe(second);
  });
});
