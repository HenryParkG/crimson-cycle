const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let width, height;

// Input
const keys = {};
let isStatsOpen = false;
let isInvOpen = false;
let mouseX = 0;
let mouseY = 0;
let mouseDown = false;
let rightMouseDown = false;
let worldMouseX = 0;
let worldMouseY = 0;

// Game State
let lastTime = 0;
let cameraX = 0;
let cameraY = 0;
let score = 0;
let isGameOver = false;
let enemySpawnTimer = 0;
let enemySpawnRate = 3.0;

// RPG Stats
let exp = 0;
let level = 1;
let expToNextLevel = 10;

// Entities
let player;
let enemies = [];
let particles = [];
let damageTexts = [];
let projectiles = [];
let enemyProjectiles = [];
let droppedItems = [];
let groundDebris = [];

let gameState = 'MENU';
let selectedClass = null;
