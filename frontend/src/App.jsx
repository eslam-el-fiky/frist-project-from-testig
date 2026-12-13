import { useCallback, useEffect, useState } from 'react';
import { imageUrl, request } from './api.js';

const TOKEN_KEY = 'fieldnotes-token';
const USER_KEY = 'fieldnotes-user';

function readSession() {
  try {
    return {
      token: sessionStorage.getItem(TOKEN_KEY) || '',
      userId: sessionStorage.getItem(USER_KEY) || ''
    };
  } catch {
    return { token: '', userId: '' };
  }
}

function App() {
  const [session, setSession] = useState(readSession);
  const [mode, setMode] = useState('login');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [status, setStatus] = useState('');
  const [authFields, setAuthFields] = useState({ name: '', email: '', password: '' });
  const [postFields, setPostFields] = useState({ title: '', content: '' });
  const [image, setImage] = useState(null);
  const [editing, setEditing] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);

  const loadFeed = useCallback(async (nextPage = 1) => {
    const result = await request(`/feed/posts?page=${nextPage}`, { token: session.token });
    setPosts(result.posts || []);
    setTotalItems(Number(result.totalItems) || 0);
  }, [page, session.token]);

  const loadStatus = useCallback(async () => {
    const result = await request('/auth/status', { token: session.token });
    setStatus(result.status || '');
  }, [session.token]);

  useEffect(() => {
    if (!session.token) return;
    setPage(1);
    Promise.all([loadFeed(1), loadStatus()]).catch(error => {
      setNotice(error.message);
      if (error.message.toLowerCase().includes('authenticat')) logout();
    });
  }, [session.token, loadFeed, loadStatus]);

  function saveSession(data) {
    const nextSession = { token: data.token, userId: data.userId };
    try {
      sessionStorage.setItem(TOKEN_KEY, data.token);
      sessionStorage.setItem(USER_KEY, data.userId);
    } catch {
      // The session still works in memory when storage is unavailable.
    }
    setSession(nextSession);
    setNotice('You’re signed in. Welcome to Fieldnotes.');
  }

  function logout() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore unavailable browser storage.
    }
    setSession({ token: '', userId: '' });
    setPosts([]);
    setStatus('');
    setSelectedPost(null);
    setNotice('');
  }

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      if (mode === 'signup') {
        await request('/auth/signup', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authFields)
        });
        setMode('login');
        setNotice('Account created. Sign in to continue.');
      } else {
        const result = await request('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: authFields.email, password: authFields.password })
        });
        saveSession(result);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await request('/auth/status', {
        method: 'PATCH',
        token: session.token,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      setNotice('Your status has been updated.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(post) {
    setEditing(post._id);
    setPostFields({ title: post.title, content: post.content });
    setImage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetPostForm() {
    setEditing(null);
    setPostFields({ title: '', content: '' });
    setImage(null);
  }

  async function submitPost(event) {
    event.preventDefault();
    if (!editing && !image) {
      setNotice('Choose a PNG or JPEG image to publish your post.');
      return;
    }
    setBusy(true);
    setNotice('');
    const body = new FormData();
    body.append('title', postFields.title);
    body.append('content', postFields.content);
    if (image) body.append('image', image);
    else {
      const current = posts.find(post => post._id === editing);
      body.append('image', current?.imageUrl || '');
    }
    try {
      await request(editing ? `/feed/post/${editing}` : '/feed/post', {
        method: editing ? 'PUT' : 'POST',
        token: session.token,
        body
      });
      resetPostForm();
      await loadFeed(page);
      setNotice(editing ? 'Post updated.' : 'Your post is live.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(postId) {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    setBusy(true);
    try {
      await request(`/feed/post/${postId}`, { method: 'DELETE', token: session.token });
      const nextPage = posts.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadFeed(nextPage);
      setNotice('Post deleted.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function viewPost(postId) {
    setBusy(true);
    try {
      const result = await request(`/feed/post/${postId}`, { token: session.token });
      setSelectedPost(result.post);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePage(nextPage) {
    setPage(nextPage);
    setBusy(true);
    try {
      await loadFeed(nextPage);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(totalItems / 2));

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Fieldnotes home">
          <span className="brand-mark">f.</span>
          <span>fieldnotes</span>
        </a>
        {session.token ? (
          <button className="quiet-button" onClick={logout}>Sign out</button>
        ) : (
          <span className="top-note">A little space to share</span>
        )}
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button aria-label="Dismiss message" onClick={() => setNotice('')}>×</button>
        </div>
      )}

      {!session.token ? (
        <section className="welcome-grid">
          <div className="welcome-copy">
            <p className="eyebrow">YOUR EVERYDAY, DOCUMENTED</p>
            <h1>Small moments.<br /><em>Worth keeping.</em></h1>
            <p className="intro">A calm corner of the internet for the things you notice, make, and want to remember.</p>
            <div className="welcome-detail"><span>✳</span> Photos, thoughts, little bits of life.</div>
          </div>
          <form className="panel auth-panel" onSubmit={submitAuth}>
            <div className="tab-row">
              <button type="button" className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => setMode('login')}>Sign in</button>
              <button type="button" className={mode === 'signup' ? 'tab active' : 'tab'} onClick={() => setMode('signup')}>Create account</button>
            </div>
            <h2>{mode === 'login' ? 'Welcome back' : 'Make yourself at home'}</h2>
            <p className="muted">{mode === 'login' ? 'Pick up right where you left off.' : 'Your own place to collect the good stuff.'}</p>
            {mode === 'signup' && (
              <label>Your name
                <input required minLength="1" value={authFields.name} onChange={event => setAuthFields({ ...authFields, name: event.target.value })} placeholder="How should we call you?" />
              </label>
            )}
            <label>Email address
              <input required type="email" autoComplete="email" value={authFields.email} onChange={event => setAuthFields({ ...authFields, email: event.target.value })} placeholder="you@example.com" />
            </label>
            <label>Password
              <input required type="password" minLength="5" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={authFields.password} onChange={event => setAuthFields({ ...authFields, password: event.target.value })} placeholder="At least 5 characters" />
            </label>
            <button className="primary-button wide" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create my account'} <span>↗</span></button>
            {mode === 'login' && (
              <p className="demo-credentials">Demo: create an account from the Sign up tab, then sign in with it.</p>
            )}
          </form>
        </section>
      ) : (
        <>
          <section className="dashboard-heading">
            <div>
              <p className="eyebrow">YOUR LITTLE CORNER</p>
              <h1>Good to see you<span className="period">.</span></h1>
              <p className="intro">What’s something you’d like to remember?</p>
            </div>
            <form className="status-card" onSubmit={updateStatus}>
              <label htmlFor="status">A note about today</label>
              <div className="status-input">
                <input id="status" value={status} onChange={event => setStatus(event.target.value)} placeholder="I am new!" maxLength="160" />
                <button aria-label="Save status" disabled={busy}>↗</button>
              </div>
            </form>
          </section>

          <section className="composer panel">
            <div className="section-title">
              <div className="icon-tile">✳</div>
              <div><h2>{editing ? 'Edit your note' : 'Add to your story'}</h2><p className="muted">{editing ? 'A few words can change everything.' : 'Pair a photo with a thought.'}</p></div>
            </div>
            <form onSubmit={submitPost} className="post-form">
              <label>Title
                <input required minLength="5" maxLength="120" value={postFields.title} onChange={event => setPostFields({ ...postFields, title: event.target.value })} placeholder="A title for this moment" />
              </label>
              <label>Your note
                <textarea required minLength="5" rows="3" value={postFields.content} onChange={event => setPostFields({ ...postFields, content: event.target.value })} placeholder="What’s on your mind?" />
              </label>
              <div className="form-actions">
                <label className="upload-button">
                  <input type="file" accept="image/png,image/jpeg" onChange={event => setImage(event.target.files?.[0] || null)} />
                  <span>＋</span> {image ? image.name : editing ? 'Replace photo (optional)' : 'Add a photo'}
                </label>
                <div className="submit-actions">
                  {editing && <button className="quiet-button" type="button" onClick={resetPostForm}>Cancel</button>}
                  <button className="primary-button" disabled={busy}>{editing ? 'Save changes' : 'Share post'} <span>↗</span></button>
                </div>
              </div>
            </form>
          </section>

          <section className="feed-section">
            <div className="feed-heading"><div><p className="eyebrow">FROM YOUR JOURNAL</p><h2>Your moments <span>({totalItems})</span></h2></div></div>
            {posts.length ? (
              <div className="post-grid">
                {posts.map(post => {
                  const owner = String(post.creator?._id || post.creator || '') === session.userId;
                  return (
                    <article className="post-card" key={post._id}>
                      {post.imageUrl && <img className="post-image" src={imageUrl(post.imageUrl)} alt="" />}
                      <div className="post-body">
                        <div className="post-meta"><span>{post.createdAt ? new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'A moment ago'}</span><span className="dot">·</span><span>{owner ? 'You' : 'From the community'}</span></div>
                        <h3>{post.title}</h3>
                        <p>{post.content}</p>
                        <div className="post-controls">
                          <button onClick={() => viewPost(post._id)}>Read post</button>
                          {owner && <><button onClick={() => startEdit(post)}>Edit</button><button className="delete-link" onClick={() => deletePost(post._id)}>Delete</button></>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : <div className="empty-state"><span>◌</span><h3>No moments here yet</h3><p>Share your first photo and note above.</p></div>}
            {pageCount > 1 && (
              <div className="pagination">
                <button disabled={page <= 1 || busy} onClick={() => changePage(page - 1)}>← Previous</button>
                <span>Page {page} of {pageCount}</span>
                <button disabled={page >= pageCount || busy} onClick={() => changePage(page + 1)}>Next →</button>
              </div>
            )}
          </section>
        </>
      )}
      {selectedPost && (
        <div className="modal-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget) setSelectedPost(null);
        }}>
          <section className="post-modal panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" aria-label="Close post" onClick={() => setSelectedPost(null)}>×</button>
            {selectedPost.imageUrl && <img className="post-image" src={imageUrl(selectedPost.imageUrl)} alt="" />}
            <div className="post-body">
              <p className="post-meta">{selectedPost.createdAt ? new Date(selectedPost.createdAt).toLocaleDateString() : 'A moment ago'}</p>
              <h2 id="modal-title">{selectedPost.title}</h2>
              <p>{selectedPost.content}</p>
            </div>
          </section>
        </div>
      )}
      <footer>Made for the little things <span>✳</span></footer>
    </main>
  );
}

export default App;
