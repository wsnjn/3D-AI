# Create-vue创建项目

## 新建文件夹 AI聊天前端

![74906648510](C:\Users\xm281\AppData\Local\Temp\1749066485102.png)



### 在该路径下cmd打开终端

~~~html
node -v //查看版本号，验证是否安装
~~~

### 在该目录下安装vue3环境

~~~html
npm init vue@latest
~~~

#### 设置项目名称勾选四个选项

![74906688075](C:\Users\xm281\AppData\Local\Temp\1749066880753.png)

#### 安装环境

~~~html
cd AIchat
npm install
npm run dev
~~~

##  把文件给vscode打开，修正项目目录

因为我们这个项目包含3D模型，所以我们需要在public文件夹下放入3D模型的包models 该包中包含需要的3D模型文件"cute_home_robot.glb"，这种glb文件包含了动作



### 只需在src目录下新建一个文件夹services

该目录用于放关于第三方语音播报的支持文件（文本转语音）

### assets文件夹的内容全部删除

该目录用于放一些图片属于用处不大的文件夹块

### components文件夹的内容全部删除新建两个组件

#### ModelViewer.vue(单纯的3D模型展示没有其他功能)

~~~html
<template>
  <div class="left-half">
    <div id="model-container" ref="modelContainer"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const modelContainer = ref(null)

let scene, camera, renderer, model, controls
let animationFrameId
let mixer
let clock = new THREE.Clock()

async function loadModel() {
  if (!modelContainer.value) return

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf0f0f0)

  camera = new THREE.PerspectiveCamera(
    75,
    modelContainer.value.clientWidth / modelContainer.value.clientHeight,
    0.1,
    1000
  )
  camera.position.set(0, 2, 4)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(modelContainer.value.clientWidth, modelContainer.value.clientHeight)
  modelContainer.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.enableZoom = false
  controls.enableRotate = true
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.target.set(0, 0, 0)
  controls.update()

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(0, 1, 1)
  scene.add(directionalLight)

  const loader = new GLTFLoader()
  try {
    const gltf = await loader.loadAsync('/models/cute_home_robot.glb')
    model = gltf.scene
    model.scale.set(1, 1, 1)
    model.position.set(0, -0.6, 0)
    scene.add(model)

    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model)
      const action = mixer.clipAction(gltf.animations[0])
      action.play()
    }

    animate()
  } catch (err) {
    console.error('模型加载失败:', err)
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate)
  controls.update()
  if (mixer) {
    const delta = clock.getDelta()
    mixer.update(delta)
  }
  renderer.render(scene, camera)
}

function onWindowResize() {
  if (camera && renderer && modelContainer.value) {
    camera.aspect = modelContainer.value.clientWidth / modelContainer.value.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(modelContainer.value.clientWidth, modelContainer.value.clientHeight)
  }
}

onMounted(() => {
  loadModel()
  window.addEventListener('resize', onWindowResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
  if (renderer) renderer.dispose()
})
</script>

<style scoped>
.left-half {
  width: 50%; /* 左侧占50%宽度 */
  background-color: #f5f5f5;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
}

#model-container {
  width: 100%; /* 模型容器占满左侧容器的宽度 */
  height: 100%; /* 模型容器占满左侧容器的高度 */
  max-height: 100%;
  box-sizing: border-box;
}
</style>

~~~



#### ThreeModelViewer.vue

该组件的功能较强大，具有预设对话和语音快捷指令（将3D模型展示放在了页面右下角并拉远了视角），禁用了滚轮发大功能，仅支持Ctrl+鼠标左键拖动，左键转动和双击打开语音识别（打开的是浏览器的麦克风需要授权，浏览器会将语音转为文本，这个文本会用于1.预设回答检测2.快捷语音指令处理3.文本传递），该项目的快捷指令暂时只能实现页面跳转后续会添加（模型跳舞与人物互动，语音输入法等）

~~~html
<template>
  <div ref="modelContainer" class="model-container"></div>
</template>

<script>
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

export default {
  name: 'ThreeModelViewer',
  data() {
    return {
      mixer: null,
      animationFrameId: null,
      renderer: null,
      controls: null,
      isDragging: false,
      offsetX: 0,
      offsetY: 0,
      abortController: null,
      isOrbiting: false,
      clickStartPos: null,
      presetAnswers: {
        // "你好": "你好！我是3D模型查看器，有什么可以帮你的吗？",
        // "谢谢": "不客气，很高兴能帮到你！",
        // "再见": "再见，欢迎下次再来！",
        // "怎么用": "你可以拖动我查看不同角度，点击我可以和我聊天。",
        // "帮助": "你可以对我说：你好、谢谢、再见、怎么用等简单指令。",
        // "你是谁": "我是一个3D模型查看器，可以加载和展示3D模型。",
        // "模型": "这是一个3D模型，你可以用鼠标拖动旋转查看。",
        // "叫爸爸": "爸爸！"
      },
      // 添加快捷指令映射
      voiceCommands: {
        "返回登录页面": this.navigateToLogin,
        "跳转到注册页面": this.navigateToRegister,
         "查看历史记录": this.navigateToChatHistory,
         "返回首页":this.navigateToHome,
         "发表文章":this.navigateToArticle,
         "查看论坛":this.navigateToArticleWatch,
        // 可以在这里添加更多快捷指令
        // "其他命令": this.otherCommandFunction
      }
    };
  },
  mounted() {
    this.initThree();
    this.setupDrag();
  },
  beforeUnmount() {
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    if (this.renderer) this.renderer.dispose();
    if (this.controls) this.controls.dispose();
    this.removeDragListeners();
  },
  methods: {
    
    // 初始化Three.js场景、相机、渲染器等
    initThree() {
      const scene = new THREE.Scene();
      scene.background = null;

      const camera = new THREE.PerspectiveCamera(75, 150 / 150, 0.1, 1000);
      camera.position.set(0, 1, 3);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(150, 150);
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setClearColor(0x000000, 0); // 透明背景
      this.$refs.modelContainer.appendChild(renderer.domElement);
      this.renderer = renderer;

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(1, 1, 1);
      scene.add(directionalLight);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.enableZoom = false;  // 禁止缩放
      controls.enablePan = false;   // 禁止平移

      // 监听旋转开始和结束，标记状态
      controls.addEventListener('start', () => { this.isOrbiting = true; });
      controls.addEventListener('end', () => { this.isOrbiting = false; });

      this.controls = controls;

      // 绑定点击开始位置，用于判断点击还是拖动
      renderer.domElement.addEventListener('pointerdown', (e) => {
        this.clickStartPos = { x: e.clientX, y: e.clientY };
      });

      // 监听pointerup判断是否点击（无旋转且移动距离小于阈值）
      renderer.domElement.addEventListener('pointerup', (e) => {
        const dx = e.clientX - this.clickStartPos.x;
        const dy = e.clientY - this.clickStartPos.y;
        const moved = Math.hypot(dx, dy);
        if (!this.isOrbiting && moved < 4) {
          this.handleClick();
        }
      });

      // 加载GLB模型
      const loader = new GLTFLoader();
      loader.load(
        "./models/cute_home_robot.glb",
        (gltf) => {
          const model = gltf.scene;
          model.scale.set(0.5, 0.5, 0.5);
          scene.add(model);

          model.traverse((child) => {
            if (child.isMesh) {
              child.userData.clickable = true;
            }
          });

          if (gltf.animations && gltf.animations.length > 0) {
            this.mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach(clip => {
              this.mixer.clipAction(clip).play();
            });
          }

          // 改为监听双击事件启动语音识别
          renderer.domElement.addEventListener('dblclick', () => {
            this.handleClick();
          });

          this.animate(scene, camera, controls, this.mixer);
        },
        undefined,
        (error) => {
          console.error('模型加载失败:', error);
        }
      );
    },

    animate(scene, camera, controls, mixer) {
      this.animationFrameId = requestAnimationFrame(() => this.animate(scene, camera, controls, mixer));
      if (mixer) mixer.update(0.01);
      controls.update();
      this.renderer.render(scene, camera);
    },

    // 设置拖拽事件监听
    setupDrag() {
      const container = this.$refs.modelContainer;
      container.addEventListener('mousedown', this.handleMouseDown);
      document.addEventListener('mousemove', this.handleMouseMove);
      document.addEventListener('mouseup', this.handleMouseUp);
    },

    // 移除拖拽监听
    removeDragListeners() {
      const container = this.$refs.modelContainer;
      container.removeEventListener('mousedown', this.handleMouseDown);
      document.removeEventListener('mousemove', this.handleMouseMove);
      document.removeEventListener('mouseup', this.handleMouseUp);
    },

    // 鼠标按下处理（按住Ctrl+左键才拖拽）
    handleMouseDown(e) {
      if (e.button === 0 && e.ctrlKey) {
        this.isDragging = true;
        const rect = this.$refs.modelContainer.getBoundingClientRect();
        this.offsetX = e.clientX - rect.left;
        this.offsetY = e.clientY - rect.top;
        if (this.controls) this.controls.enabled = false;
        e.preventDefault();
      }
    },

    // 鼠标移动处理，限制容器在视口内
    handleMouseMove(e) {
      if (!this.isDragging) return;
      const container = this.$refs.modelContainer;
      let x = e.clientX - this.offsetX;
      let y = e.clientY - this.offsetY;
      const maxX = window.innerWidth - container.offsetWidth;
      const maxY = window.innerHeight - container.offsetHeight;
      x = Math.max(0, Math.min(maxX, x));
      y = Math.max(0, Math.min(maxY, y));
      container.style.left = `${x}px`;
      container.style.top = `${y}px`;
    },

    // 鼠标松开，结束拖拽并恢复控制器状态
    handleMouseUp() {
      this.isDragging = false;
      if (this.controls) this.controls.enabled = true;
    },

    // 点击模型触发语音识别
    async handleClick() {
      await this.startSpeechRecognition();
    },

    // 语音识别相关
    startSpeechRecognition() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert("你的浏览器不支持语音识别");
        return Promise.reject("Speech recognition not supported");
      }

      const recognition = new SpeechRecognition();
      recognition.lang = 'zh-CN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      return new Promise((resolve, reject) => {
        recognition.onstart = () => {
          console.log("🎤 开始监听，请讲话...");
        };

        recognition.onerror = (event) => {
          console.error("语音识别错误:", event.error);
          this.speak("抱歉，我没有听清楚，请再说一遍。");
          reject(new Error("Speech recognition error: " + event.error));
        };

        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          console.log("🗣️ 你说的是:", transcript);

          // 首先检查是否匹配预设答案
          if (this.checkPresetAnswers(transcript)) {
            // 如果匹配预设答案，已经执行了对应操作，不需要再处理
            console.log("检测到预设答案，已执行对应操作");
          }
          // 然后检查是否是快捷指令
          else if (this.checkAndExecuteVoiceCommands(transcript)) {
            // 如果是快捷指令，已经执行了对应操作，不需要再处理
            console.log("检测到快捷指令，已执行对应操作");
          }
          // 如果既不是预设答案也不是快捷指令，发送到父组件
          else {
            this.$emit('speech-recognized', transcript);
          }

          resolve(transcript);
        };

        recognition.onend = () => {
          console.log("语音识别结束");
        };

        recognition.start();
      });
    },

    // 检查是否匹配预设答案
    checkPresetAnswers(text) {
      // 遍历所有预设答案关键词
      for (const [keyword, answer] of Object.entries(this.presetAnswers)) {
        // 检查语音内容是否包含关键词（简单匹配，实际项目可能需要更复杂的匹配逻辑）
        if (text.includes(keyword)) {
          console.log(`检测到预设答案关键词: ${keyword}`);
          // 执行对应的回答
          this.speak(answer);
          return true; // 返回true表示已处理预设答案
        }
      }
      return false; // 返回false表示没有处理预设答案
    },

    // 检查是否是快捷指令
    checkAndExecuteVoiceCommands(text) {
      // 遍历所有快捷指令
      for (const [command, action] of Object.entries(this.voiceCommands)) {
        // 检查语音内容是否包含命令（简单匹配，实际项目可能需要更复杂的匹配逻辑）
        if (text.includes(command)) {
          console.log(`检测到快捷指令: ${command}`);
          // 执行对应的动作
          action();
          return true; // 返回true表示已处理快捷指令
        }
      }
      return false; // 返回false表示没有处理快捷指令
    },

    // 导航到登录页面
    navigateToLogin() {
      // 使用Vue Router进行导航
      this.$router.push('/login');
    },

    // 导航到注册页面
    navigateToRegister() {
      // 使用Vue Router进行导航
      this.$router.push('/register');
    },
// 新增的方法：导航到聊天历史页面
  navigateToChatHistory() {
    // 使用Vue Router进行导航
    this.$router.push('/chat-history');
  },
  navigateToHome() {
    // 使用Vue Router进行导航
    this.$router.push('/home');
  },
  navigateToArticle() {
    // 使用Vue Router进行导航
    this.$router.push('/article');
  },
  navigateToArticleWatch() {
    // 使用Vue Router进行导航
    this.$router.push('/articles-watch');
  },
    // 语音合成
    speak(text) {
      if (!window.speechSynthesis) {
        alert("当前浏览器不支持语音合成");
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "zh-CN";
      utter.rate = 1;
      window.speechSynthesis.speak(utter);
    }
  }
};
</script>

<style scoped>
.model-container {
  width: 150px;
  height: 150px;
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 999;
  background: transparent;
  cursor: move;
  user-select: none;
  left: auto;
  top: auto;
}
</style>

~~~

## router文件夹http的url路径设置

设置views文件夹下的文件打开路径，全是一级路由暂时没有二级

~~~html
// src/router/index.js
// import { createRouter, createWebHistory } from 'vue-router'
import { createRouter, createWebHashHistory } from 'vue-router'
import Login from '../views/login/LoginPage.vue'
import Home from '../views/home/HomeComponent.vue'
import Register from '../views/register/RegisterPage.vue'
import ChatHistory from '@/views/history/ChatHistory.vue'
import PostArticle from '@/views/article/PostArticle.vue'
import ArticleWatch from '@/views/article/ArticleWatch.vue'
import ArticleOne from '@/views/article/ArticleOne.vue'
import VoiceChat from '@/views/chat/VoiceChat.vue'
const routes = [
  {
    path: '/',
    redirect: '/home'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/home',
    name: 'Home',
    component: Home
  },
    {
    path: '/chat-history',
    name: 'ChatHistory',
    component: ChatHistory
  },
  {
    path:'/article',
    name:'PostArticle',
    component:PostArticle
  },
  {
    path:'/articles-watch',
    name:'ArticleWatch',
    component:ArticleWatch
  },
    {
    path: '/article/:id/:username',
    name: 'ArticleOne',
    component: ArticleOne,
    props: true,  // 这样路由参数可以直接作为props传给组件
  },
    {
    path: '/chat',
    name: 'VoiceChat',
    component: VoiceChat,
    props: true,  // 这样路由参数可以直接作为props传给组件
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router

~~~



## services文件夹下的tts.js文件配置

目前使用的是ElevenLabs公司的第三方api，网站https://elevenlabs.io/app/home，需要注册账号和api，我的API_KEY = "sk_3731bf2d9357069ab4e49b9cdd7b1417e85d9d65652cdaba"，有一定的免费额度，足够测试使用，后续会改为本地部署tts用于长期使用

~~~html

// 你的ElevenLabs API Key（替换成你的）
const API_KEY = "sk_3731bf2d9357069ab4e49b9cdd7b1417e85d9d65652cdaba";

/**
 * 生成并播放中文二次元风格语音（不下载MP3）
 * @param {string} text - 要合成的文本（支持中文）
 * @param {string} voiceId - 语音ID（默认是中文二次元风格）
 */
export async function playWithElevenLabs(text, voiceId = "fQj4gJSexpu8RDE2Ii5m") {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

  try {
    // 关键修改：显式设置语言为中文（zh）
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": API_KEY
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2", // 去除隐藏字符！
        voice_settings: {
          stability: 1,
          similarity_boost: 1,
          language: "zh" // 强制使用中文（关键！）
        }
      })
    });

    if (!response.ok) {
      throw new Error("语音生成失败");
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    audio.play();

    console.log("中文语音生成并播放成功！");
  } catch (error) {
    console.error("语音生成失败:", error);
  }
}

~~~

## stores文件夹的用户信息设置

因为涉及到用户的登录，所以有些功能是和用户的id和name挂钩的，比如聊天记录（该内容相对重要，因为现在的ai是没有长期记忆的，只有短期记忆，对于想要实现更友好的交互的用户来说是一局限性，比如赋给ai人物特性可以是：二次元人物,虚拟男女朋友，动物，动漫角色等），论坛，文章发表

~~~html
import { defineStore } from 'pinia';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: null,
    userInfo: null,
  }),
  actions: {
    setUserToken(token) {
      this.token = token;
      localStorage.setItem('token', token);
    },
    setUserInfo(userInfo) {
      this.userInfo = userInfo;
      localStorage.setItem('userInfo', JSON.stringify(userInfo));
    },
    clearUserInfo() {
      this.token = null;
      this.userInfo = null;
      localStorage.removeItem('token');
      localStorage.removeItem('userInfo');
    },
    initFromLocalStorage() {
      const token = localStorage.getItem('token');
      const userInfoStr = localStorage.getItem('userInfo');

      if (token) this.token = token;
      if (userInfoStr) {
        try {
          this.userInfo = JSON.parse(userInfoStr);
        } catch (error) {
          console.error('解析用户信息失败:', error);
        }
      }
    }
  }
});

~~~

## views文件夹

### article 文章块

#### 发表文章PostArticle.vue

~~~html
<template>
   <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
  <div class="page-container">
    <div class="form-container">
      <h1 class="form-title">发布文章</h1>
      <form @submit.prevent="submitArticle" class="article-form">
        <div class="form-row">
          <label for="title" class="form-label">标题</label>
          <input
            id="title"
            v-model="title"
            type="text"
            class="form-input"
            required
          />
        </div>

        <div class="form-row">
          <label for="content" class="form-label">内容</label>
          <div class="textarea-wrapper">
            <textarea
              id="content"
              v-model="content"
              class="form-textarea"
              rows="1"
              ref="contentTextarea"
              @input="adjustTextareaHeight"
              required
            ></textarea>
          </div>
        </div>

        <div class="form-row">
  <label class="form-label">分类</label>
  <div class="checkbox-group">
    <label v-for="cat in categories" :key="cat" class="checkbox-label">
      <input
        type="checkbox"
        :value="cat"
        v-model="selectedCategories"
      />
      {{ cat }}
    </label>
  </div>
</div>


        <button type="submit" class="submit-button">提交文章</button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useUserStore } from '@/stores/user'
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';
const userStore = useUserStore()

const categories = ['默认', '测试', '最新']  // 固定分类列表
const selectedCategories = ref([])          // 选中的分类数组

const title = ref('')
const content = ref('')
const contentTextarea = ref(null)

const submitArticle = async () => {
  const userId = userStore.userInfo?.id

  if (!userId) {
    alert('用户未登录，无法发布文章')
    return
  }
 if (selectedCategories.value.length === 0) {
    alert('请至少选择一个分类')
    return
  }
  try {
    const res = await axios.post('http://localhost:3000/api/articles', {
      title: title.value,
      content: content.value,
       category: selectedCategories.value.join(','),  // 多选分类用逗号拼接传给后端
      user_id: userId
    })
    alert('提交成功，文章 ID：' + res.data.id)
    title.value = ''
    content.value = ''
     selectedCategories.value = []
  } catch (err) {
    alert('提交失败')
    console.error(err)
  }
}

const adjustTextareaHeight = () => {
  if (contentTextarea.value) {
    contentTextarea.value.style.height = 'auto'
    contentTextarea.value.style.height = contentTextarea.value.scrollHeight + 'px'
  }
}

onMounted(() => {
  adjustTextareaHeight()
})
</script>

<style scoped>
.page-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 20px;
}

.form-container {
  width: 100%;
  max-width: 600px;
  background-color: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.form-title {
  text-align: center;
  margin-bottom: 30px;
  font-size: 24px;
  color: #333;
}

.article-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 15px;
}

.form-label {
  width: 80px;
  font-weight: 600;
  color: #555;
}

.form-input, .form-textarea {
  width: 450px;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
  box-sizing: border-box;
}

.form-textarea {
  resize: none;
  min-height: 300px;
  overflow-y: hidden;
}

.submit-button {
  background-color: #4285f4;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.submit-button:hover {
  background-color: #3367d6;
}

/* Hide the resize handle in all browsers */
.form-textarea::-webkit-resizer {
  display: none;
}

.form-textarea::-moz-resizer {
  display: none;
}

.form-textarea:-ms-resizer {
  display: none;
}

.form-textarea::resizer {
  display: none;
}

.checkbox-group {
  display: flex;
  gap: 20px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
}

</style>

~~~

#### 论坛ArticleWatch.vue

~~~html
<template>
  <div class="container">
    <div>
      <ThreeModelViewer @speech-recognized="handleSpeechRecognized" />
    </div>
    <div class="article-section">
      <!-- 标题单独一行 -->
      <h2 class="forum-title">论坛</h2>

      <!-- 筛选框单独一行，左右分布 -->
      <div class="filters-row">
        <label class="filter-left">
          筛选成员：
          <select v-model="selectedUserId" @change="fetchArticles">
            <option value="">全部成员</option>
            <option v-for="user in users" :key="user.id" :value="user.id">
              {{ user.username }}
            </option>
          </select>
        </label>

        <label class="filter-right">
          筛选分类：
          <select v-model="selectedCategory" @change="fetchArticles">
            <option value="">全部分类</option>
            <option v-for="category in categories" :key="category" :value="category">
              {{ category }}
            </option>
          </select>
        </label>
      </div>

      <ul class="article-list">
        <li v-for="article in articles" :key="article.id" class="article-item">
          <h3>
            <router-link
              :to="{ name: 'ArticleOne', params: { id: article.id, username: article.username } }"
              class="article-title-link"
            >
              {{ article.title }}
            </router-link>
          </h3>
          <p>作者：{{ article.username }}</p>
          <p class="article-content">{{ article.content }}</p>
          <small>发布时间：{{ article.created_at }}</small>
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';

export default {
  components: {
    ThreeModelViewer,
  },
  data() {
    return {
      users: [],
      articles: [],
      categories: [],
      selectedUserId: '',
      selectedCategory: '',
    };
  },
  created() {
    this.fetchUsers();
    this.fetchCategories();
    this.fetchArticles();
  },
  methods: {
    async fetchUsers() {
      try {
        const res = await axios.get('http://localhost:3000/api/user');
        this.users = res.data;
        console.log('成功获取用户:', this.users);
      } catch (error) {
        console.error('获取用户失败', error);
      }
    },
    async fetchCategories() {
      try {
        this.categories = ['默认', '测试','最新'];
      } catch (error) {
        console.error('获取分类失败', error);
      }
    },
    async fetchArticles() {
      try {
        let url = 'http://localhost:3000/api/articles-watch?';

        if (this.selectedUserId) {
          url += `userId=${this.selectedUserId}&`;
        }
        if (this.selectedCategory) {
          url += `category=${encodeURIComponent(this.selectedCategory)}&`;
        }

        const res = await axios.get(url);
        if (res.data.code === 200) {
          this.articles = res.data.data;
          console.log('成功获取文章:', this.articles);
        } else {
          this.articles = [];
          console.log('文章获取失败，返回数据:', res.data);
        }
      } catch (error) {
        console.error('获取文章失败', error);
      }
    },
  },
};
</script>

<style scoped>
.container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  text-align: center;
}

.article-content {
  display: -webkit-box;
  display: box; /* 标准写法，但支持度较低 */
  -webkit-box-orient: vertical;
  box-orient: vertical; /* 标准写法，但支持度较低 */
  -webkit-line-clamp: 2;
  line-clamp: 2; /* 标准属性，兼容性一般 */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
}


.article-section {
  margin-top: 30px;
  text-align: left;
}

/* 标题单独居中 */
.forum-title {
  text-align: center;
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 20px;
}

/* 筛选框一行，左右分布 */
.filters-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
}

.article-list {
  list-style: none;
  padding: 0;
  margin: 20px 0;
}

.article-item {
  border: 1px solid #ccc;
  border-radius: 8px;
  padding: 15px 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
  background-color: #fff;
}

.article-item h3 {
  margin-top: 0;
}

.article-title-link {
  color: #5b9bd5;
  text-decoration: none;
}

.article-title-link:visited {
  color: #5b9bd5;
}

.article-title-link:hover {
  color: #4a8ac2;
  text-decoration: underline;
}

select {
  margin-left: 10px;
  padding: 4px 8px;
}
</style>

~~~

#### 单篇文章查看ArticleOne.vue

~~~html
<template>
    <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
  <div class="article-one-container">
    <h2>{{ article.title }}</h2>
    <p><strong>作者：</strong>{{ article.username }}</p>
    <p>{{ article.content }}</p>
    <small>发布时间：{{ article.created_at }}</small>
  </div>
</template>

<script>
import axios from 'axios';
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';
export default {
  components: {
    ThreeModelViewer,
  },
  props: ['id', 'username'],  // 接收路由传来的参数

  data() {
    return {
      article: null,
      loading: false,
      error: null,
    };
  },

  created() {
    this.fetchArticle();
  },

  methods: {
    async fetchArticle() {
      this.loading = true;
      try {
        // 假设你的接口可以用id和username查询文章，调整为你的实际接口
        const res = await axios.get('http://localhost:3000/api/article-detail', {
          params: { id: this.id, username: this.username }
        });

        if (res.data.code === 200 && res.data.data) {
          this.article = res.data.data;
        } else {
          this.error = '文章未找到';
        }
      } catch (e) {
        this.error = '加载文章失败';
        console.error(e);
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
.article-one-container {
  max-width: 700px;
  margin: 30px auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 8px;
}
</style>

~~~



### chat 智能体块

该部分内容也相对重要一些，需要个人本地部署大模型和ragflow（优势可以根据自己的知识库创建助理，其实就是智能体，该智能体会提供独属于其的api用于在网站内调用，因为电脑性能问题每个问题的回复可能需要等待较长时间），相比长期记忆功能，他是一个独立人物，可以人物是游戏内的npc只知道关于自己的信息，玩家一视同仁



~~~html
<template>
  <div class="ragflow-chat-container">
    <h1>RAGFlow 智能助手</h1>

    <div class="session-control">
      <div class="dropdown">
        <label>选择助手：</label>
        <select v-model="selectedChatId" @change="loadSessions">
          <option v-for="chat in availableChats" :value="chat.id" :key="chat.id">
            {{ chat.name }} ({{ chat.id }})
          </option>
        </select>
      </div>

      <div class="dropdown">
        <label>选择会话：</label>
        <select v-model="sessionId" @change="loadSessionMessages">
          <option value="">-- 新建会话 --</option>
          <option v-for="session in availableSessions" :value="session.id" :key="session.id">
            {{ session.name }} ({{ formatDate(session.create_time) }})
          </option>
        </select>
      </div>

      <div class="button-group">
        <button @click="createNewSession" :disabled="!selectedChatId || loading">
          <span v-if="loading">创建中...</span>
          <span v-else>新建会话</span>
        </button>
        <button @click="deleteSession" :disabled="!sessionId" class="danger">
          删除会话
        </button>
      </div>
    </div>

    <div class="chat-box">
      <div class="messages" ref="messagesContainer">
        <div v-for="(msg, index) in messages" :key="index"
             :class="['message', msg.role]">
          <div class="message-content">{{ msg.content }}</div>
          <div v-if="msg.reference" class="message-reference">
            <div class="reference-title">引用来源：</div>
            <div v-for="(doc, docIndex) in msg.reference.doc_aggs" :key="docIndex" class="reference-doc">
              {{ docIndex + 1 }}. {{ doc.doc_name }} (相似度: {{ doc.max_similarity.toFixed(2) }})
            </div>
          </div>
          <div class="message-time">{{ formatTime(msg.create_time) }}</div>
        </div>
        <div v-if="streaming" class="message assistant">
          <div class="message-content">{{ streamContent }}<span class="cursor">▌</span></div>
        </div>
      </div>

      <div class="input-area">
        <textarea v-model="newMessage" @keydown.enter.exact.prevent="sendMessage"
                 placeholder="输入您的问题..." :disabled="!selectedChatId" rows="3"></textarea>
        <div class="controls">
          <label class="stream-toggle">
            <input type="checkbox" v-model="useStream"> 流式响应
          </label>
          <button @click="sendMessage" :disabled="!selectedChatId || sending">
            <span v-if="sending">发送中...</span>
            <span v-else>发送 (Enter)</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, nextTick } from 'vue';

export default {
  setup() {
    // 配置
    const apiKey = 'ragflow-ZjYjdiYzkyM2ZmMTExZjBhMGVjNzZhZT';
    const serverAddress = 'http://192.168.0.103:80';

    // 状态
    const availableChats = ref([]);
    const availableSessions = ref([]);
    const selectedChatId = ref('');
    const sessionId = ref('');
    const messages = ref([]);
    const newMessage = ref('');
    const loading = ref(false);
    const sending = ref(false);
    const streaming = ref(false);
    const streamContent = ref('');
    const useStream = ref(true);
    const lastReference = ref(null);
    const messagesContainer = ref(null);

    // 初始化加载
    onMounted(async () => {
      await loadChats();
    });

    // 自动滚动到底部
    const scrollToBottom = () => {
      nextTick(() => {
        if (messagesContainer.value) {
          messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
        }
      });
    };

    // 加载聊天助手列表
    const loadChats = async () => {
      try {
        const res = await fetch(`${serverAddress}/api/v1/chats`, {
          headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const { code, data } = await res.json();
        if (code === 0 && data?.length) {
          availableChats.value = data;
          selectedChatId.value = data[0].id;
          await loadSessions();
        }
      } catch (error) {
        console.error('加载助手失败:', error);
        addErrorMessage(`加载助手失败: ${error.message}`);
      }
    };

    // 加载会话列表
    const loadSessions = async () => {
      if (!selectedChatId.value) return;

      try {
        const res = await fetch(
          `${serverAddress}/api/v1/chats/${selectedChatId.value}/sessions?page_size=50&orderby=create_time&desc=true`,
          { headers: { 'Authorization': `Bearer ${apiKey}` } }
        );
        const { code, data } = await res.json();
        if (code === 0) {
          availableSessions.value = data;
          if (data.length) {
            sessionId.value = data[0].id;
            await loadSessionMessages();
          } else {
            messages.value = [];
          }
        }
      } catch (error) {
        console.error('加载会话失败:', error);
        addErrorMessage(`加载会话失败: ${error.message}`);
      }
    };

    // 加载会话消息
    const loadSessionMessages = async () => {
      if (!sessionId.value) {
        messages.value = [];
        return;
      }

      try {
        const session = availableSessions.value.find(s => s.id === sessionId.value);
        if (session) {
          messages.value = session.messages || [];
          scrollToBottom();
        }
      } catch (error) {
        console.error('加载消息失败:', error);
        addErrorMessage(`加载消息失败: ${error.message}`);
      }
    };

    // 添加错误消息
    const addErrorMessage = (message) => {
      messages.value.push({
        content: message,
        role: 'error',
        create_time: Date.now()
      });
      scrollToBottom();
    };

    // 创建新会话
    const createNewSession = async () => {
      if (!selectedChatId.value || loading.value) return;

      loading.value = true;
      try {
        const res = await fetch(
          `${serverAddress}/api/v1/chats/${selectedChatId.value}/sessions`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              name: `会话-${new Date().toLocaleString()}`,
              user_id: "user-" + Math.random().toString(36).substring(2, 9)
            })
          }
        );

        const { code, data } = await res.json();
        if (code === 0) {
          sessionId.value = data.id;
          messages.value = data.messages || [];
          await loadSessions();
          addWelcomeMessage();
        } else {
          addErrorMessage(`创建会话失败: ${data?.message || '未知错误'}`);
        }
      } catch (error) {
        console.error('创建会话失败:', error);
        addErrorMessage(`创建会话失败: ${error.message}`);
      } finally {
        loading.value = false;
      }
    };

    // 添加欢迎消息
    const addWelcomeMessage = () => {
      if (messages.value.length === 0) {
        messages.value.push({
          content: `您好！我是${availableChats.value.find(c => c.id === selectedChatId.value)?.name || 'AI助手'}，请问有什么可以帮您？`,
          role: 'assistant',
          create_time: Date.now()
        });
        scrollToBottom();
      }
    };

    // 删除会话
    const deleteSession = async () => {
      if (!sessionId.value || !confirm('确定要删除此会话吗？所有对话记录将永久丢失。')) return;

      try {
        const res = await fetch(
          `${serverAddress}/api/v1/chats/${selectedChatId.value}/sessions`,
          {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              ids: [sessionId.value]
            })
          }
        );

        const { code } = await res.json();
        if (code === 0) {
          sessionId.value = '';
          messages.value = [];
          await loadSessions();
        } else {
          addErrorMessage('删除会话失败');
        }
      } catch (error) {
        console.error('删除会话失败:', error);
        addErrorMessage(`删除会话失败: ${error.message}`);
      }
    };

    // 发送消息（支持流式和非流式）
    const sendMessage = async () => {
      if (!newMessage.value.trim() || !selectedChatId.value || sending.value) return;

      sending.value = true;
      streaming.value = useStream.value;
      streamContent.value = '';
      lastReference.value = null;

      const userMessage = {
        content: newMessage.value,
        role: 'user',
        create_time: Date.now()
      };
      messages.value.push(userMessage);
      const question = newMessage.value;
      newMessage.value = '';
      scrollToBottom();

      try {
        if (useStream.value) {
          await processStreamResponse(question);
        } else {
          await processNormalResponse(question);
        }
      } catch (error) {
        console.error('发送失败:', error);
        addErrorMessage(`发送失败: ${error.message}`);
      } finally {
        sending.value = false;
        streaming.value = false;
      }
    };

    // 处理流式响应
    const processStreamResponse = async (question) => {
      const response = await fetch(
        `${serverAddress}/api/v1/chats/${selectedChatId.value}/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'text/event-stream'
          },
          body: JSON.stringify({
            question,
            stream: true,
            session_id: sessionId.value
          })
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // 处理可能的多条消息
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || ''; // 保留不完整的部分

        for (const part of parts) {
          if (!part.startsWith('data:')) continue;

          try {
            const data = JSON.parse(part.replace('data:', '').trim());
            if (data.code === 0 && data.data !== true) {
              if (data.data.answer) {
                streamContent.value = data.data.answer;
              }
              if (data.data.reference) {
                lastReference.value = data.data.reference;
              }
              scrollToBottom();
            }
          } catch (e) {
            console.error('解析流数据失败:', e);
          }
        }
      }

      // 流结束，保存完整消息
      if (streamContent.value) {
        messages.value.push({
          content: streamContent.value,
          role: 'assistant',
          create_time: Date.now(),
          reference: lastReference.value
        });
        scrollToBottom();
      }
    };

    // 处理普通响应
    const processNormalResponse = async (question) => {
      const response = await fetch(
        `${serverAddress}/api/v1/chats/${selectedChatId.value}/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            question,
            stream: false,
            session_id: sessionId.value
          })
        }
      );

      const { code, data } = await response.json();
      if (code === 0) {
        messages.value.push({
          content: data.answer,
          role: 'assistant',
          create_time: Date.now(),
          reference: data.reference
        });
        scrollToBottom();
      } else {
        throw new Error(data?.message || '请求失败');
      }
    };

    // 辅助函数
    const formatTime = (timestamp) => {
      if (!timestamp) return '';
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (timestamp) => {
      if (!timestamp) return '';
      const date = new Date(timestamp);
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    return {
      availableChats,
      availableSessions,
      selectedChatId,
      sessionId,
      messages,
      newMessage,
      loading,
      sending,
      streaming,
      streamContent,
      useStream,
      messagesContainer,
      loadSessions,
      createNewSession,
      deleteSession,
      sendMessage,
      formatTime,
      formatDate
    };
  }
};
</script>

<style>
/* 基础样式 */
:root {
  --primary-color: #4a6fa5;
  --secondary-color: #166088;
  --accent-color: #4fc3f7;
  --error-color: #f44336;
  --success-color: #4caf50;
  --text-color: #333;
  --light-text: #666;
  --border-color: #ddd;
  --bg-color: #f9f9f9;
  --user-bubble: #e3f2fd;
  --assistant-bubble: #f1f1f1;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  line-height: 1.6;
  color: var(--text-color);
  background-color: #f5f5f5;
}

/* 容器样式 */
.ragflow-chat-container {
  max-width: 1000px;
  margin: 20px auto;
  padding: 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

h1 {
  text-align: center;
  color: var(--primary-color);
  margin-bottom: 20px;
  font-weight: 500;
}

/* 会话控制区域 */
.session-control {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 20px;
  padding: 15px;
  background-color: var(--bg-color);
  border-radius: 6px;
}

.dropdown {
  display: flex;
  flex-direction: column;
}

.dropdown label {
  margin-bottom: 5px;
  font-size: 0.9em;
  color: var(--light-text);
}

.dropdown select {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: white;
  font-size: 0.95em;
}

.button-group {
  grid-column: 1 / -1;
  display: flex;
  gap: 10px;
}

button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  background-color: var(--primary-color);
  color: white;
  cursor: pointer;
  font-size: 0.95em;
  transition: background-color 0.2s;
  flex: 1;
}

button:hover {
  background-color: var(--secondary-color);
}

button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

button.danger {
  background-color: var(--error-color);
}

button.danger:hover {
  background-color: #d32f2f;
}

/* 聊天区域 */
.chat-box {
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
  height: calc(100vh - 280px);
  min-height: 500px;
  display: flex;
  flex-direction: column;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background-color: var(--bg-color);
}

.message {
  margin-bottom: 15px;
  max-width: 85%;
  padding: 12px 15px;
  border-radius: 12px;
  word-wrap: break-word;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.message.user {
  margin-left: auto;
  background-color: var(--user-bubble);
  border-bottom-right-radius: 4px;
}

.message.assistant {
  margin-right: auto;
  background-color: var(--assistant-bubble);
  border-bottom-left-radius: 4px;
}

.message.error {
  margin: 10px auto;
  max-width: 90%;
  background-color: #ffebee;
  color: var(--error-color);
  text-align: center;
}

.message-content {
  line-height: 1.5;
  font-size: 0.95em;
}

.message-reference {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(0, 0, 0, 0.1);
  font-size: 0.8em;
  color: var(--light-text);
}

.reference-title {
  font-weight: bold;
  margin-bottom: 4px;
}

.reference-doc {
  margin-left: 10px;
  margin-bottom: 3px;
}

.message-time {
  margin-top: 5px;
  font-size: 0.75em;
  color: var(--light-text);
  text-align: right;
}

.cursor {
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

/* 输入区域 */
.input-area {
  padding: 15px;
  background-color: white;
  border-top: 1px solid var(--border-color);
}

textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  resize: none;
  font-family: inherit;
  font-size: 0.95em;
  margin-bottom: 10px;
}

textarea:focus {
  outline: none;
  border-color: var(--accent-color);
  box-shadow: 0 0 0 2px rgba(79, 195, 247, 0.2);
}

.controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stream-toggle {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.9em;
  color: var(--light-text);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .chat-container {
    margin: 10px;
    padding: 15px;
  }

  .session-control {
    grid-template-columns: 1fr;
  }

  .chat-box {
    height: calc(100vh - 240px);
  }

  .message {
    max-width: 90%;
  }
}

@media (max-width: 480px) {
  h1 {
    font-size: 1.5em;
  }

  .dropdown select, button, textarea {
    font-size: 0.9em;
  }
}
</style>

~~~

### history 历史记录块

简单的历史记录查看，没有什么特殊的

~~~html
<template>
    <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
  <div class="chat-history-container">
    <h2>聊天历史记录</h2>

    <div v-if="loading" class="loading">
      加载中...
    </div>

    <div v-else-if="error" class="error">
      {{ error }}
    </div>

    <div v-else-if="history.length === 0" class="empty-history">
      暂无聊天记录
    </div>

    <div v-else class="history-list">
      <div v-for="(item, index) in history" :key="index" class="history-item">
        <div class="history-question">
          <strong>问题：</strong> {{ item.question }}
        </div>
        <div class="history-answer">
          <strong>回答：</strong> {{ item.answer }}
        </div>
        <div class="history-time">
          <strong>时间：</strong> {{ formatDate(item.created_at) }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useUserStore } from '@/stores/user';
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';

const userStore = useUserStore();
const history = ref([]);
const loading = ref(true);
const error = ref(null);

// 格式化日期时间
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString(); // 根据浏览器设置格式化日期时间
};

// 获取聊天历史记录
const fetchChatHistory = async () => {
  try {
    // 从Pinia store获取当前用户ID
    const userId = userStore.userInfo?.id;

    if (!userId) {
      throw new Error('未获取到用户ID');
    }

    // 发送请求获取聊天历史记录
    const response = await axios.get(`http://localhost:3000/api/chat-history?userId=${userId}`);

    if (response.data.code === 200) {
      history.value = response.data.history;
    } else {
      throw new Error(response.data.message || '获取聊天历史记录失败');
    }
  } catch (err) {
    console.error('获取聊天历史记录出错:', err);
    error.value = err.message || '获取聊天历史记录失败';
  } finally {
    loading.value = false;
  }
};

// 组件挂载时获取聊天历史记录
onMounted(() => {
  fetchChatHistory();
});
</script>

<style scoped>
.chat-history-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

h2 {
  text-align: center;
  margin-bottom: 20px;
}

.loading, .error, .empty-history {
  text-align: center;
  padding: 20px;
  font-size: 16px;
}

.error {
  color: red;
}

.history-list {
  border: 1px solid #eee;
  border-radius: 8px;
  overflow: hidden;
}

.history-item {
  padding: 15px;
  border-bottom: 1px solid #eee;
}

.history-item:last-child {
  border-bottom: none;
}

.history-question {
  margin-bottom: 10px;
  font-weight: bold;
}

.history-answer {
  margin-bottom: 10px;
  background-color: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
}

.history-time {
  font-size: 12px;
  color: #666;
}
</style>

~~~



### 登录块

~~~html
<template>
 <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
  <div class="login-page">
    <form class="login-container" @submit.prevent="handleLogin">
      <h2 class="title">用户登录</h2>
      <input
        type="text"
        v-model="loginForm.username"
        placeholder="用户名"
        class="input"
        required
      />
      <input
        type="password"
        v-model="loginForm.password"
        placeholder="密码"
        class="input"
        required
      />
      <button type="submit" class="login-button">登录</button>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user' // 导入用户状态管理
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';

const router = useRouter()
const userStore = useUserStore() // 创建用户状态管理实例

const loginForm = ref({
  username: '',
  password: '',
})

/**
 * 处理登录逻辑
 */
function handleLogin() {
  // 验证表单
  if (!loginForm.value.username || !loginForm.value.password) {
    alert('用户名和密码不能为空')
    return
  }

  // 发送登录请求
  axios
    .post('http://localhost:3000/api/login', {
      username: loginForm.value.username,
      password: loginForm.value.password,
    })
    .then((response) => {
      // 打印完整的响应数据，用于调试
      console.log('登录成功，完整响应数据:', response.data);

      // 检查响应是否包含code字段，并且值为200（表示成功）
      if (response.data && response.data.code === 200) {
        // 打印从服务器返回的用户信息
        console.log('服务器返回的用户信息:', response.data.user);

        // 存储用户信息（不再存储token，因为使用直接传递userId的方案）
        userStore.setUserInfo(response.data.user);
        console.log('存储的用户信息:', response.data.user);

        // 跳转到首页
        router.push('/home')

        // 打印Pinia store中的用户信息，确认是否存储成功
        console.log('当前Pinia store中的用户信息:', userStore.userInfo);
      } else {
        // 如果code不是200，表示登录失败
        console.error('登录失败:', response.data.message || '未知错误');
        alert('登录失败，请检查用户名或密码');
      }
    })
    .catch((error) => {
      // 处理请求错误
      console.error('登录请求出错:', error);
      alert('登录失败，请检查网络连接或稍后再试');
    });
}
</script>

<style scoped>
/* 样式保持不变 */
.login-page {
  width: 100vw;
  height: 100vh;
  background: url('@/assets/1.png') no-repeat center center;
  background-size: cover;
  display: flex;
  justify-content: center;
  align-items: center;
}

.login-container {
  background: rgba(255, 255, 255, 0.1);
  padding: 40px 30px;
  border-radius: 12px;
  text-align: center;
  color: rgb(72, 133, 247);
  width: 300px;
}

.title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 30px;
}

.input {
  width: 90%;
  margin: 10px 0;
  padding: 10px;
  border: none;
  border-bottom: 1px solid white;
  background: transparent;
  color: rgb(0, 0, 0);
  font-size: 16px;
  outline: none;
}

.login-button {
  margin-top: 20px;
  width: 100%;
  padding: 10px;
  background-color: transparent;
  border: 1px solid #00d1ff;
  color: #00d1ff;
  font-size: 16px;
  cursor: pointer;
  transition: 0.3s;
}

.login-button:hover {
  background-color: #00d1ff;
  color: white;
}
</style>

~~~

### 注册块

~~~html
<template>
    <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
  <div class="register-page">
    <form class="register-container" @submit.prevent="handleRegister">
      <h2 class="title">用户注册</h2>
      <input
        type="text"
        v-model="registerForm.username"
        placeholder="用户名"
        class="input"
        required
      />
      <input
        type="password"
        v-model="registerForm.password"
        placeholder="密码"
        class="input"
        required
      />
      <input
        type="password"
        v-model="registerForm.confirmPassword"
        placeholder="确认密码"
        class="input"
        required
      />
      <button type="submit" class="register-button">注册</button>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import ThreeModelViewer from '@/components/ThreeModelViewer.vue';
const router = useRouter()

const registerForm = ref({
  username: '',
  password: '',
  confirmPassword: '',
})

function handleRegister() {
  const { username, password, confirmPassword } = registerForm.value

  if (!username || !password || !confirmPassword) {
    alert('所有字段不能为空')
    return
  }

  if (password !== confirmPassword) {
    alert('两次输入的密码不一致')
    return
  }

  axios
    .post('http://localhost:3000/api/register', {
      username,
      password,
    })
    .then((response) => {
      console.log('注册成功:', response.data)
      alert('注册成功，请登录')
      router.push('/login')
    })
    .catch((error) => {
      console.error('注册失败:', error)
      alert('注册失败，请重试')
    })
}
</script>

<style scoped>
.register-page {
  width: 100vw;
  height: 100vh;
  background: url('@/assets/1.png') no-repeat center center;
  background-size: cover;
  display: flex;
  justify-content: center;
  align-items: center;
}

.register-container {
  background: rgba(255, 255, 255, 0.1);
  padding: 40px 30px;
  border-radius: 12px;
  text-align: center;
  /* backdrop-filter: blur(8px); */
  color: rgb(72, 133, 247);
  width: 300px;
}

.title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 30px;
}

.input {
  width: 90%;
  margin: 10px 0;
  padding: 10px;
  border: none;
  border-bottom: 1px solid white;
  background: transparent;
  color: rgb(0, 0, 0);
  font-size: 16px;
  outline: none;
}

.register-button {
  margin-top: 20px;
  width: 100%;
  padding: 10px;
  background-color: transparent;
  border: 1px solid #00d1ff;
  color: #00d1ff;
  font-size: 16px;
  cursor: pointer;
  transition: 0.3s;
}

.register-button:hover {
  background-color: #00d1ff;
  color: white;
}
</style>

~~~



### 主页面块

很重要的一部分，该页面布局（左半侧展示3D模型，因为现在的3D模型还没有实现互动功能相对无聊，右半侧展示AI聊天的框架，采用接入deepseek），右下角就是功能相对较完善的3D模型，是我所认为的智能体agent，双击可以使用语音快捷指令，也可以通过麦克风给AI发送消息，具有语音识别文本转化和传递的功能

~~~html
<template>
  <div>
    <div><ThreeModelViewer @speech-recognized="handleSpeechRecognized" /></div>
    <div class="container">
      <ModelViewer />
      <div class="right-half">
        <div class="chat-header">
          <div class="header-content">
            <div class="header-avatar">
              <img :src="userInfo?.avatar || defaultAvatar" alt="" />
            </div>
            <div class="header-info">
              <h2>{{ userInfo?.username || '用户' }}</h2>
            </div>
          </div>
        </div>
        <div class="chat-container">
          <div class="chat-messages" ref="chatMessagesContainer">
            <h2>AI 聊天</h2>
            <div v-if="loading" class="message ai-message">
              <div class="typing-indicator">AI 正在思考中...</div>
            </div>
            <div v-if="error" class="message error-message">错误：{{ error }}</div>
            <div class="chat-history">
              <div
                v-for="(msg, index) in chatHistory"
                :key="index"
                :class="['message', msg.role === 'user' ? 'user-message' : 'ai-message']"
              >
                <div class="message-content">
                  <div v-if="msg.role === 'user'" class="user-label">你</div>
                  <div v-if="msg.role === 'ai'" class="ai-label">AI</div>
                  <div class="message-text">{{ msg.content }}</div>
                  <div v-if="msg.role === 'ai'" class="speaker-icon" @click="toggleSpeak(index)">
                    {{ msg.isSpeaking ? '🔊' : '📢' }}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="input-area">
            <input v-model="question" placeholder="请输入你的问题" @keyup.enter="handleSend" />
            <button @click="handleSend">发送</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted, nextTick } from 'vue'
import ThreeModelViewer from '@/components/ThreeModelViewer.vue'
import ModelViewer from '@/components/ModelViewer.vue'
import { useUserStore } from '@/stores/user'
import defaultAvatar from '@/assets/1.png'
import { playWithElevenLabs } from '@/services/tts.js' // 导入ElevenLabs服务

const userStore = useUserStore()
const userInfo = ref(userStore.userInfo)
const question = ref('')
const chatHistory = ref([])
const loading = ref(false)
const error = ref('')
const chatMessagesContainer = ref(null)

// 移除未使用的 isSpeaking 变量
// const isSpeaking = ref(false); // 这个变量不再需要

// 在组件挂载时获取用户信息（如果尚未获取）
onMounted(async () => {
  if (!userInfo.value) {
    userInfo.value = userStore.userInfo
  }
  // 加载历史聊天记录
  if (userInfo.value?.id) {
    try {
      const response = await fetch(
        `http://localhost:3000/api/chat-history?userId=${userInfo.value.id}`
      )
      const data = await response.json()
      if (data.code === 200 && data.history) {
        const reversedHistory = [...data.history].reverse()
        chatHistory.value = reversedHistory.map((record) => ({
          role: record.question ? 'user' : 'assistant',
          content: record.question || record.answer,
          isSpeaking: false, // 每条消息初始化朗读状态
        }))
      }
    } catch (e) {
      console.error('加载历史记录失败:', e)
      error.value = '加载聊天历史失败'
    }
  }
  await nextTick()
  scrollToBottom()
})

// 使用ElevenLabs生成并播放语音
const speak = async (text) => {
  try {
    // 直接调用ElevenLabs服务，不需要isSpeaking变量
    await playWithElevenLabs(text, 'fQj4gJSexpu8RDE2Ii5m') // 使用中文二次元语音
  } catch (error) {
    console.error('语音播放失败:', error)
    // 回退到浏览器原生API（可选）
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'zh-CN'
      utterance.rate = 1
      window.speechSynthesis.speak(utterance)
    } else {
      console.error('当前浏览器不支持语音合成')
    }
  }
}

// 切换朗读/暂停状态（ElevenLabs不支持暂停，这里只能重新播放或不做任何操作）
const toggleSpeak = async (msgIndex) => {
  const msg = chatHistory.value[msgIndex]
  if (msg && msg.role === 'ai') {
    // 直接调用speak函数，不需要检查isSpeaking
    await speak(msg.content, msgIndex)
  }
}

// 处理从3D模型组件识别到的语音
function handleSpeechRecognized(text) {
  console.log('Received speech:', text)
  question.value = text
  handleSend()
}

// 修改getAIAnswer函数（保持不变）
async function getAIAnswer(q, messagesForAI) {
  console.log('准备发送AI回答请求 - 问题:', q)
  // 准备消息历史 - 包含完整的聊天历史（从旧到新）
  const messages = [
    { role: 'system', content: '你是一个有帮助的AI助手。' },
    ...messagesForAI, // 使用从旧到新的历史记录
    { role: 'user', content: q },
  ]
  try {
    const response = await fetch('http://localhost:3000/api/deepseek-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    })
    console.log('收到AI回答的响应 - 状态码:', response.status)
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'API请求失败')
    }
    const data = await response.json()
    return data.choices[0].message.content
  } catch (e) {
    console.error('AI回答失败:', e)
    return '抱歉，我暂时无法回答这个问题。请稍后再试。'
  }
}

// 保存聊天记录
async function saveChatHistory(q, a) {
  // 获取当前用户的ID - 确保不为undefined
  const userId = userStore.userInfo?.id
  if (!userId) {
    const errorMsg = '无法保存聊天记录：用户未登录或用户ID无效'
    console.error(errorMsg)
    throw new Error(errorMsg)
  }
  try {
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userStore.token}`, // 添加认证头
      },
      body: JSON.stringify({
        question: q,
        answer: a,
        userId: Number(userId), // 确保是数字类型
      }),
    })
    const data = await response.json()
    if (!response.ok) {
      console.error('保存失败详情:', data)
      throw new Error(data.message || '保存聊天记录失败')
    }
    return data
  } catch (e) {
    console.error('保存聊天记录失败:', e)
    throw new Error(e.message || '保存请求发送失败')
  }
}

// 滚动到底部的方法
function scrollToBottom() {
  if (chatMessagesContainer.value) {
    chatMessagesContainer.value.scrollTop = chatMessagesContainer.value.scrollHeight
  }
}

async function handleSend() {
  error.value = ''
  if (!question.value.trim()) {
    error.value = '请输入问题'
    return
  }
  loading.value = true
  const userQuestion = question.value.trim()
  try {
    // 1. 添加用户消息到chatHistory
    chatHistory.value.push({
      role: 'user',
      content: userQuestion,
      isSpeaking: false,
    })
    // 2. 立即添加"AI正在思考中..."消息
    chatHistory.value.push({
      role: 'ai',
      content: 'AI 正在思考中...',
      isSpeaking: false,
    })
    // 3. 准备发送给AI的历史记录（从旧到新）
    const messagesForAI = chatHistory.value.map((msg) => ({
      role: msg.role === 'ai' ? 'assistant' : msg.role,
      content: msg.content,
    }))
    // 4. 获取AI回答
    const aiAnswer = await getAIAnswer(userQuestion, messagesForAI)
    // 5. 替换"AI正在思考中..."为实际回答
    chatHistory.value.pop() // 移除思考中提示
    const aiMsg = {
      role: 'ai',
      content: aiAnswer,
      isSpeaking: false,
    }
    chatHistory.value.push(aiMsg) // 添加实际回答
    // 6. 保存记录
    let retryCount = 0
    while (retryCount < 3) {
      try {
        await saveChatHistory(userQuestion, aiAnswer)
        break
      } catch (e) {
        retryCount++
        if (retryCount >= 3) throw e
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
    }
    // 7. 语音朗读
    speak(aiAnswer, chatHistory.value.length - 1)
    question.value = ''
  } catch (e) {
    error.value = e.message
    console.error('处理错误:', e)
    if (e.message.includes('401') || e.message.includes('认证')) {
      error.value = '会话已过期，请重新登录'
    }
  } finally {
    loading.value = false
    scrollToBottom()
  }
}
</script>
<style scoped>
/* Reset some default styles that might interfere */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
/* 修复布局问题 */
.container {
  display: flex;
  height: 100vh; /* 使容器占据整个视口高度 */
  width: 100%;
  min-width: 0; /* Prevent flex items from overflowing */
}
.right-half {
  width: 50%; /* 右侧占50%宽度 */
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.chat-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: rgba(255, 255, 255, 0.5); /* 半透明白色背景 */
  backdrop-filter: blur(8px); /* 毛玻璃效果（可选） */
  padding: 12px 16px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #ddd;
}
.header-content {
  display: flex;
  align-items: center;
  justify-content: center; /* 使内容居中 */
  width: 100%; /* 确保内容占满可用空间 */
}
.header-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 12px;
}
.header-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.header-info {
  display: flex;
  flex-direction: column;
}
.header-info h2 {
  font-size: 18px;
  margin: 0;
  text-align: center; /* 使用户名居中 */
}
/* 移除了.user-status样式，因为不再需要显示在线状态 */
.chat-container {
  flex: 1; /* 聊天容器占满右侧容器的剩余空间 */
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.chat-messages {
  flex: 1; /* 聊天消息区域占满聊天容器的剩余空间 */
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 10px;
  box-sizing: border-box;
}
.input-area {
  display: flex;
  padding: 10px;
  border-top: 1px solid #eee;
}
input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  margin-right: 10px;
}
button {
  padding: 10px 20px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
button:hover {
  background-color: #45a049;
}
.message {
  max-width: 60%; /* 最大宽度为60% */
  padding: 10px 15px;
  border-radius: 18px;
  position: relative;
  width: fit-content;
  width: -moz-fit-content; /* Firefox支持 */
}
.user-message {
  margin-top: 10px;
  align-self: flex-end;
  background-color: #dcf8c6;
  margin-left: auto;
}
.ai-message {
  margin-top: 10px;
  align-self: flex-start;
  background-color: #f1f0f0;
}
.message-content {
  display: flex;
  flex-direction: column;
}
.user-label,
.ai-label {
  font-size: 12px;
  font-weight: bold;
  margin-bottom: 4px;
}
.user-label {
  color: #4caf50;
}
.ai-label {
  color: #555;
}
.message-text {
  word-break: break-word;
}
.typing-indicator {
  display: inline-block;
  padding: 5px;
}
.error-message {
  color: red;
  background-color: #ffeeee;
  padding: 10px;
  border-radius: 4px;
  text-align: center;
}
/* 喇叭图标样式 */
.speaker-icon {
  cursor: pointer;
  margin-top: 5px;
  font-size: 18px;
}
/* 响应式设计 - 在小屏幕上改变布局 */
@media (max-width: 768px) {
  .container {
    flex-direction: column;
  }
  .left-half,
  .right-half {
    width: 100%;
  }
  .left-half {
    height: 50vh; /* 在小屏幕上，左侧占50%视口高度 */
  }
  .right-half {
    height: 50vh; /* 在小屏幕上，右侧占50%视口高度 */
  }
}
</style>

~~~

## App.vue

~~~html
<!-- App.vue -->
<template>
  <div>
    <!-- 这里会根据路由显示对应的页面 -->
    <router-view />
  </div>
</template>

<script setup>
// 你也可以在这里监听路由等操作
</script>

<style scoped>
/* 局部样式 */
</style>

<style>
/* 全局样式，清除默认边距和设置背景 */
html, body {
  margin: 0;
  padding: 0;
}
#app {
  height: 100%;
}
</style>

~~~



## main.js



~~~html

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'  // 合并了这句

import App from './App.vue'
import router from './router'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(createPinia())
app.use(router)
app.use(ElementPlus)  // 加了这一行

app.mount('#app')

~~~



## index.html

~~~html
<!DOCTYPE html>
<html lang="">
  <head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ai聊天</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
  <!-- 在 <head> 或 <body> 的最后添加 -->
</html>
<!-- 在你的 public/index.html 中添加 -->

~~~



## vite.config.js

~~~html
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  base:'./',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})

~~~





# 傻瓜式教学

## 浏览器成功打开页面展示内容也正确

### views文件夹新建home（新建HomeComponent.vue）,login（LoginPage.vue）,register（RegisterPage）三个文件夹

### vite.config.js,  App.vue,  main.js,  index.html四个文件使用我的就行只是格式要求没有内容

### router文件夹下的index.js配置路径

~~~html
import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/login/LoginPage.vue'
import Home from '../views/home/HomeComponent.vue'
import Register from '../views/register/RegisterPage.vue'

const routes = [
  {
    path: '/',
    redirect: '/home'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
    {
    path: '/home',
    name: 'Home',
    component: Home
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

~~~

import { createRouter, createWebHistory } from 'vue-router'可以理解为引入vue的官方函数

**//引入你配置的文件路径**

import Login from '../views/login/LoginPage.vue'

import Home from '../views/home/HomeComponent.vue'

import Register from '../views/register/RegisterPage.vue'

**//设置’/‘路径打开的文件**

 {

​    path: '/',

​    redirect: '/home'

  },

**//设置'/login'打开的文件**

  {

​    path: '/login',

​    name: 'Login',

​    component: Login

  },

**//设置'/register'打开的文件**

  {

​    path: '/register',

​    name: 'Register',

​    component: Register

  },

​                                                                                         ***<u>没看懂的继续看后面的</u>***



### vscode打开终端 

#### 安装pnpm

~~~html
pnpm install
~~~

#### 安装element-plus组件

~~~html
pnpm add element-plus
~~~

### 运行项目

~~~html
pnpm dev
~~~

![74907314138](C:\Users\xm281\AppData\Local\Temp\1749073141384.png)



这里的Local:   http://localhost:5174/便是url路径，或者说网址？

 http://localhost:5174/便是提到的‘/’路径

http://localhost:5174/login便是提到的‘/login’路径

## 编辑登录页面

后端采用node，写好接口http://localhost:3000/api/login

直接丢给ai，告诉他根据接口写个登录页面就行(很丑但能用，登录成功会跳到主页)

![74907429075](C:\Users\xm281\AppData\Local\Temp\1749074290758.png)

或者直接用我的好看(♥∀♥)，记得写user.js（也是照搬就行）

记得注释掉import ThreeModelViewer from '@/components/ThreeModelViewer.vue'，我们暂时不放

## 编辑注册页面

后端的接口是http://localhost:3000/api/register

也是直接丢给ai，丑丑的

![74907473190](C:\Users\xm281\AppData\Local\Temp\1749074731906.png)

直接用我的好看(♥∀♥)

## 编辑主页面

根据后端调用接口http://localhost:3000/api/deepseek-chat

唯一注意的就是传入的数据必须是数组

 data() {

​    return {

​      messages: [] 

​    }

  },

因为我们其实不是一条数据，而是一整个数据库的聊天历史记录（这样我们才能实现假的‘长期记忆’）

### 整体逻辑

发送按钮触发handleSend()函数，handleSend()内调用getAIAnswer(userQuestion, messagesForAI)，userQuestion便是文本框的问题，messagesForAI为旧历史记录+（userQuestion+'AI 正在思考中...'这一条半成品新历史记录），getAIAnswer获得的aiAnswer替换'AI 正在思考中...'，chatHistory.value.pop()**作用：移除数组中最后一条消息**。所以我们一定要先添加问题再加答案

**思路导图：**

消息发送处理逻辑
├─ 触发条件
│  └─ 用户点击发送按钮
├─ handleSend() 执行步骤
│  ├─ 获取输入
│  │  ├─ userQuestion: 文本框内容
│  │  └─ messagesForAI: 旧历史记录
│  ├─ 构建临时消息
│  │  ├─ 添加用户问题
│  │  └─ 追加"AI 正在思考中..."（占位）
│  ├─ 调用AI接口
│  │  └─ getAIAnswer(userQuestion, messagesForAI)
│  └─ 处理响应
│     ├─ 成功 → chatHistory.value.pop() 移除占位 
│     └─           → 替换占位文本为aiAnswer
└─ 关键设计要点
   ├─ 先追加问题+占位再等回答
   ├─ pop()用于回滚假的的请求
   └─ 消息顺序保证: 用户消息必须早于AI回复



最后saveChatHistory(userQuestion, aiAnswer)把数据传给后端保存到数据库

·## 3D模型？

我们使用的是three.js

除了单纯的模型展示和做动画之类的，我们怎么和那些搞3Dweb的区分开，哦![img](file:///C:\Users\xm281\AppData\Local\Temp\SGPicFaceTpBq\30100\03A19217.png)

是的做的小小的可爱的，可以玩的，点它和它聊天，把它作为一个媒介赋予它生命，那群该死的搞3Dweb的好像在展示尸体一样，我们可以使用麦克风语音转文本，文本匹配方法，没坐，是方法，可以写函数那么可以玩的就多了，导航跳转，语音输入，聊天是目前实现的，那么接下来实现动画的拼接就好了，做很多个动画，不同的动作来实现更高的可玩性O(∩_∩)O哈哈~



那么怎么实现的?流程是什么?

const transcript = event.results[0][0].transcript;获取浏览器识别的语音文本，把它this.$emit('speech-recognized', transcript);扔出去，谁拿到都可以用， checkPresetAnswers(text) ，checkAndExecuteVoiceCommands(text)

for (const [keyword, answer] of Object.entries(this.presetAnswers)) 

// 检查语音内容是否包含关键词（简单匹配）

for (const [command, action] of Object.entries(this.voiceCommands)) 

/ 检查语音内容是否包含命令（简单匹配）

presetAnswers和voiceCommands便是我们定义的

`data() {`

​    `return {`

​      `presetAnswers: {`

​         `"你好": "你好！我是3D模型查看器，有什么可以帮你的吗？",`

​      `},`

​      `voiceCommands: {`

​        `"返回登录页面": this.navigateToLogin,`

​      `}`

































































