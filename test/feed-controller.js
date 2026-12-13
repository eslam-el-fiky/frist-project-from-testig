const { expect } = require('chai');
const sinon = require('sinon');

const User = require('../models/user');
const Post = require('../models/post');
const FeedController = require('../controllers/feed');

describe('Feed Controller', function() {
  afterEach(function() {
    sinon.restore();
  });

  it('should add a created post to the creator without a database', async function() {
    const user = {
      _id: 'test-user-id',
      name: 'Test',
      posts: [],
      save: sinon.stub()
    };
    user.save.resolves(user);
    sinon.stub(Post.prototype, 'save').resolves();
    sinon.stub(User, 'findById').resolves(user);

    const req = {
      body: {
        title: 'Test Post',
        content: 'A Test Post'
      },
      file: {
        filename: 'test-image.jpg'
      },
      userId: user._id
    };
    const res = {
      statusCode: null,
      response: null,
      status: function() {
        this.statusCode = 201;
        return this;
      },
      json: function(data) {
        this.response = data;
      }
    };

    const savedUser = await FeedController.createPost(req, res, () => {});

    expect(savedUser).to.equal(user);
    expect(user.posts).to.have.length(1);
    expect(res.statusCode).to.equal(201);
    expect(res.response.post.imageUrl).to.equal('/images/test-image.jpg');
  });
});
