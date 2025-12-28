//pdf
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const multer = require('multer');

//
const express = require('express');
const cors = require('cors');
const mysql = require('mysql');
const app = express();
const port = 3000;
const fetch = require('node-fetch'); // 如果还没安装，需运行：npm install node-fetch@2
const OPENROUTER_API_KEY = 'sk-981f7cb316d749ebbee1dd8bf19bbcad';


const axios = require('axios');
const bodyParser = require('body-parser');
const qs = require('querystring');

app.use(bodyParser.json({ limit: '1mb' }));

// 1. 使用中间件
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// 2. 配置 MySQL 数据库连接
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '345345', // ← 替换为你的密码
  database: 'cloud', // ← 替换为你的数据库名
  charset: 'utf8mb4'  // 必须要有这一行
});
// 3. 连接数据库
db.connect(err => {
  if (err) {
    console.error('数据库连接失败:', err);
    return;
  }
  console.log('数据库连接成功');

});
// 4. 查询所有用户（GET）
app.get('/api/user', (req, res) => {
  // 示例返回一个用户数组（你可以替换为数据库查询）
  const sql = 'SELECT * FROM users';
  db.query(sql, (err, results) => {
    if (err) {
      console.error('查询失败：', err);
      return res.status(500).json({ error: '数据库错误' });
    }
    res.json(results);
  });
});
// 5. 注册用户（POST）
app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
  db.query(sql, [username, password], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ code: 200, message: '注册成功', userId: result.insertId });
  });
});
// 6. 登录接口（POST）
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  console.log('收到登录请求:', req.body); // 打印接收到的请求体
  // SQL查询语句，确保查询所有需要的字段，特别是id
  const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';

  db.query(sql, [username, password], (err, results) => {
    if (err) {
      console.error('数据库查询错误:', err);
      return res.status(500).json({ error: err.message });
    }

    // 检查是否有匹配的用户
    if (results.length > 0) {
      const user = results[0];

      // 打印从数据库查询到的完整用户信息，用于调试
      console.log('数据库查询到的用户信息:', user);

      // 返回用户信息，确保包含id
      res.json({
        code: 200,
        message: '登录成功',
        user: {
          id: user.id,           // 确保返回id
          username: user.username,
          // 如果需要，可以添加其他字段，如头像等
          // avatar: user.avatar
        }
      });
    } else {
      // 用户名或密码错误
      res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }
  });
});
// 7. 获取聊天历史记录接口（GET）
app.get('/api/chat-history', (req, res) => {
  // 从请求头中获取用户token（假设你使用JWT或其他认证方式）
  // 这里简化处理，直接从查询参数中获取用户ID（实际项目中应该使用更安全的方式）
  const userId = req.query.userId;

  if (!userId) {
    return res.status(400).json({ error: '缺少用户ID参数' });
  }

  // 查询该用户的聊天历史记录，按时间倒序排列
  const sql = 'SELECT question, answer, created_at FROM chat_history WHERE user_id = ? ORDER BY created_at DESC';

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error('查询聊天历史记录失败:', err);
      return res.status(500).json({ error: '数据库查询错误' });
    }

    // 返回聊天历史记录
    res.json({
      code: 200,
      message: '获取聊天历史记录成功',
      history: results
    });
  });
});
// 8. AI 聊天接口
app.post('/api/chat', (req, res) => {
  const { question, answer, userId } = req.body;

  console.log('收到聊天记录保存请求:', req.body); // 添加日志

  // 更详细的参数验证
  if (!question || typeof question !== 'string') {
    return res.status(400).json({
      code: 400,
      message: '参数缺失或格式错误: question必须是非空字符串'
    });
  }

  if (!answer || typeof answer !== 'string') {
    return res.status(400).json({
      code: 400,
      message: '参数缺失或格式错误: answer必须是非空字符串'
    });
  }

  if (!userId || isNaN(Number(userId))) {
    return res.status(400).json({
      code: 400,
      message: '参数缺失或格式错误: userId必须是有效数字'
    });
  }
  const insertSql = 'INSERT INTO chat_history (user_id, question, answer) VALUES (?, ?, ?)';

  db.query(insertSql, [userId, question, answer], (err, result) => {
    if (err) {
      console.error('数据库插入错误:', err);
      return res.status(500).json({
        code: 500,
        message: '数据库插入错误',
        error: err.message
      });
    }

    res.json({
      code: 200,
      message: '聊天记录保存成功',
      insertId: result.insertId
    });
  });
});
// 9. DeepSeek AI 聊天接口
app.post('/api/deepseek-chat', async (req, res) => {
  try {
    const { messages } = req.body;

    // 验证消息格式
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages必须是数组' });
    }
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}` // 使用后端存储的密钥
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000
      })
    });
    if (!response.ok) {
      const error = await response.text();
      return res.status(response.status).json({ error });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('DeepSeek代理错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});
// 10. 插入文章接口
app.post('/api/articles', (req, res) => {
  const { title, content, category, user_id } = req.body;
  if (!title || !content || !category || !user_id) {
    return res.status(400).send('缺少必要字段');
  }
  const sql = 'INSERT INTO articles (title, content, category, user_id) VALUES (?, ?, ?, ?)';
  db.query(sql, [title, content, category, user_id], (err, result) => {
    if (err) {
      console.error('插入失败:', err);
      return res.status(500).send('数据库错误');
    }
    res.send({ success: true, id: result.insertId });
  });
});
// 11. 获取文章列表接口
app.get('/api/articles-watch', (req, res) => {
  const userId = req.query.userId || null;
  const category = req.query.category || null;
  let sql = `
    SELECT a.id, a.title, a.content, a.created_at, a.category, u.username
    FROM articles a
    JOIN users u ON a.user_id = u.id
  `;
  let conditions = [];
  let params = [];
  if (userId) {
    conditions.push('u.id = ?');
    params.push(userId);
  }
  if (category) {
    // 使用 LIKE 进行模糊匹配：例如 category = '学习' 时，匹配 '默认,学习,笔记'
    conditions.push('a.category LIKE ?');
    params.push(`%${category}%`);
  }
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY a.created_at DESC';
  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('查询文章失败:', err);
      return res.status(500).json({ code: 500, message: '数据库查询错误' });
    }
    res.json({
      code: 200,
      message: '文章获取成功',
      data: results
    });
  });
});
// 12. 获取文章详情接口
app.get('/api/article-detail', (req, res) => {
  const { id, username } = req.query;
  if (!id || !username) {
    return res.status(400).json({ code: 400, message: '缺少参数' });
  }
  const sql = `
    SELECT a.id, a.title, a.content, a.created_at, u.username
    FROM articles a
    JOIN users u ON a.user_id = u.id
    WHERE a.id = ? AND u.username = ?
    LIMIT 1
  `;
  db.query(sql, [id, username], (err, results) => {
    if (err) {
      return res.status(500).json({ code: 500, message: '数据库查询错误' });
    }
    if (results.length === 0) {
      return res.status(404).json({ code: 404, message: '文章未找到' });
    }
    res.json({ code: 200, message: '文章详情', data: results[0] });
  });
});
// 启动服务器
app.listen(port, () => {
  console.log(`服务器已启动：http://localhost:${port}`);
});

// 流式 DeepSeek 接口示例
app.post('/api/deepseek-chat-stream', async (req, res) => {
  const { messages } = req.body

  // 设置流式响应头
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  // 模拟流式响应
  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages,
      stream: true // 关键！要求流式响应
    })
  })

  // 将 DeepSeek 的流式响应转发给客户端
  response.body.pipe(res)
})

// 设置上传路径和文件名
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // 修复乱码：Buffer.from + toString('utf8')
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const filePath = path.join(__dirname, 'uploads', originalName);

    if (fs.existsSync(filePath)) {
      return cb(new Error('文件已存在，请重命名'), null);
    }
    cb(null, originalName);
  }
});

const upload = multer({ storage: storage });

app.post('/api/convert-pdf', upload.single('pdf'), (req, res) => {
  const pdfPath = req.file.path;
  const fileName = path.basename(pdfPath, path.extname(pdfPath));
  const outputDocxPath = path.join(__dirname, 'outputs', `${fileName}.docx`);

  const pythonScript = path.join(__dirname, 'convert', 'convert_pdf_to_docx.py');

  // 执行 Python 脚本
  execFile('python', [pythonScript, pdfPath, outputDocxPath], (err, stdout, stderr) => {
    if (err) {
      console.error('转换失败:', stderr);
      return res.status(500).json({ error: 'PDF 转换失败', detail: stderr });
    }

    console.log('转换成功:', stdout);
    // 返回下载链接或文件路径
    res.json({
      code: 200,
      message: '转换成功',
      downloadUrl: `http://localhost:3000/outputs/${fileName}.docx` // ✅ 返回完整可访问的 URL
    });
  });
});
const outputDir = path.join(__dirname, 'outputs');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}

app.use('/outputs', express.static(path.join(__dirname, 'outputs')));



// 上传文件接口
app.post('/api/upload', upload.single('file'), (req, res) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: '未上传文件' });
  }
  
  res.json({
    code: 200,
    message: '上传成功',
    fileUrl: `/uploads/${file.filename}`,
    originalName: file.originalname
  });
});

// 获取上传文件列表
app.get('/api/files', (req, res) => {
  const dir = path.join(__dirname, 'uploads');
  fs.readdir(dir, (err, files) => {
    if (err) return res.status(500).json({ error: '无法读取目录' });
    const fileList = files.map(filename => ({
      name: filename,
      url: `/uploads/${filename}`
    }));
    res.json({ code: 200, files: fileList });
  });
});

// 删除文件
app.delete('/api/delete/:filename', (req, res) => {
  const filePath = path.join(__dirname, 'uploads', req.params.filename);

  // 判断是否为文件
  fs.stat(filePath, (err, stats) => {
    if (err) {
      return res.status(404).json({ error: '文件不存在' });
    }

    if (!stats.isFile()) {
      return res.status(400).json({ error: '无法删除目录或非文件类型' });
    }

    fs.unlink(filePath, (err) => {
      if (err) {
        return res.status(500).json({ error: '删除失败' });
      }
      res.json({ code: 200, message: '删除成功' });
    });
  });
});

app.post('/api/tts', async (req, res) => {
  try {
    let { text, access_token, per = 3, spd = 5, pit = 5, vol = 5 } = req.body;
    if (!text) {
      return res.status(400).json({ error: '缺少text参数' });
    }
    // 如果没传access_token，自动获取
    if (!access_token) {
      const tokenRes = await axios.post('https://aip.baidubce.com/oauth/2.0/token', null, {
        params: {
          grant_type: 'client_credentials',
          client_id: 'g7ZZuAShqYRzIsQk1MJ2S74C',
          client_secret: 'U0rQpkKkkCGpsFvnjXQkTfbd4Tcew0i7'
        }
      });
      access_token = tokenRes.data.access_token;
    }
    const params = qs.stringify({
      tex: text,
      tok: access_token,
      cuid: 'browser_' + Math.random().toString(36).substr(2, 9),
      ctp: 1,
      lan: 'zh',
      per,
      spd,
      pit,
      vol,
      aue: 3 // mp3
    });

    const response = await axios.post(
      'https://tsn.baidu.com/text2audio',
      params,
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        responseType: 'arraybuffer'
      }
    );

    // 检查是否返回音频
    const contentType = response.headers['content-type'];
    if (contentType && contentType.startsWith('audio/')) {
      res.set('Content-Type', contentType);
      res.send(response.data);
    } else {
      // 返回的是错误信息
      res.status(500).json({ error: response.data.toString() });
    }
  } catch (error) {
    console.error('TTS接口出错:', error.response?.data || error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`服务器运行在 http://localhost:${port}`);
});
