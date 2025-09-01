const chai = require('chai');
const chaiHttp = require('chai-http');
const app = require('../app');
chai.use(chaiHttp);
const { expect } = chai;

describe('Auth API', () => {
  it('should return 400 for missing fields on register', (done) => {
    chai.request(app)
      .post('/api/auth/register')
      .send({ email: '', password: '' })
      .end((err, res) => {
        expect(res).to.have.status(400);
        done();
      });
  });

  it('should return 400 for missing fields on login', (done) => {
    chai.request(app)
      .post('/api/auth/login')
      .send({ email: '' })
      .end((err, res) => {
        expect(res).to.have.status(400);
        done();
      });
  });
}); 