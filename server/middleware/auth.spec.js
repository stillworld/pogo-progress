const jwt = require('jsonwebtoken');
const { requireAuth, optionalAuth, JWT_SECRET } = require('./auth');

describe('Auth Middleware', () => {
  let req, res, next;

  const signToken = (payload = { googleId: 'g123' }, opts = {}) =>
    jwt.sign(payload, JWT_SECRET, opts);

  const bearer = (token) => `Bearer ${token}`;

  beforeEach(() => {
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
  });

  describe('requireAuth', () => {
    it('returns 401 when no Authorization header is present', () => {
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when header does not use Bearer scheme', () => {
      req.headers.authorization = `Basic ${signToken()}`;
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 for a malformed token', () => {
      req.headers.authorization = bearer('not.a.real.token');
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 for a token signed with a different secret', () => {
      req.headers.authorization = bearer(jwt.sign({ googleId: 'g123' }, 'wrong-secret'));
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 for an expired token', () => {
      req.headers.authorization = bearer(signToken({ googleId: 'g123' }, { expiresIn: '-1s' }));
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('sets req.user and calls next for a valid token', () => {
      req.headers.authorization = bearer(signToken({ googleId: 'g123', email: 'a@b.com' }));
      requireAuth(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user.googleId).toBe('g123');
      expect(req.user.email).toBe('a@b.com');
    });
  });

  describe('optionalAuth', () => {
    it('calls next without req.user when no Authorization header is present', () => {
      optionalAuth(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user).toBeUndefined();
    });

    it('calls next without req.user for an invalid token', () => {
      req.headers.authorization = bearer('garbage');
      optionalAuth(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user).toBeUndefined();
    });

    it('sets req.user for a valid token', () => {
      req.headers.authorization = bearer(signToken({ googleId: 'g999' }));
      optionalAuth(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user.googleId).toBe('g999');
    });
  });
});
