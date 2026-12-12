const { expect } = require('chai');
const sinon = require('sinon');

const User = require('../models/user');
const AuthController = require('../controllers/auth');

describe('Auth Controller', function() {
  afterEach(function() {
    sinon.restore();
  });

  it('should return a 500 error if accessing the database fails', async function() {
    const databaseError = new Error('Database unavailable');
    sinon.stub(User, 'findOne').throws(databaseError);
    const next = sinon.spy();
    const req = {
      body: {
        email: 'test@test.com',
        password: 'tester'
      }
    };

    const result = await AuthController.login(req, {}, next);

    expect(result).to.equal(databaseError);
    expect(result).to.have.property('statusCode', 500);
    expect(next.calledOnceWithExactly(databaseError)).to.equal(true);
  });

  it('should return the status for an existing user', async function() {
    sinon.stub(User, 'findById').resolves({ status: 'I am new!' });
    const req = { userId: 'test-user-id' };
    const res = {
      statusCode: 500,
      userStatus: null,
      status: function(code) {
        this.statusCode = code;
        return this;
      },
      json: function(data) {
        this.userStatus = data.status;
      }
    };

    await AuthController.getUserStatus(req, res, () => {});

    expect(res.statusCode).to.equal(200);
    expect(res.userStatus).to.equal('I am new!');
  });
});
