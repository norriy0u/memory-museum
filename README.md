# 🏛️ Memory Museum

Transform your photographs into an immersive 3D diorama gallery. Memory Museum uses AI vision analysis and Three.js to construct a personalized, explorable 3D room around your uploaded photos, complete with era-appropriate synthesized music.

## Features

- **AI Scene Construction:** Upload a photo, and the simulated AI extracts the era, setting, mood, and visible objects, using these to build a unique 3D environment.
- **Three.js Dioramas:** The image is placed on a glowing museum pedestal. The walls, lighting, and scattered 3D objects (lamps, chairs, plants) adjust based on the AI analysis.
- **Era-Specific Audio Synthesis:** The Web Audio API procedurally generates music based on the photo's era (e.g., 50s walking bass, 80s synth arpeggios, modern ambient).
- **Exploration:** Use WASD to walk around the room, or OrbitControls to look around. On mobile, use the on-screen controls to walk.
- **Persistent Gallery:** Your uploaded memories are saved to `localStorage`, allowing you to return to the entrance and seamlessly transition between "rooms" in your gallery.
- **Capture:** Take a screenshot of your constructed diorama with the "📸" button.

## Tech Stack

- HTML5 / CSS3 (Baskerville fonts, museum aesthetic, SVG animations)
- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (Custom 3D geometries, materials, lighting, CatmullRom curves)
- Web Audio API (Oscillators, BiquadFilters)
- [html2canvas](https://html2canvas.hertzen.com/) (For exporting the scene)
- [Vite](https://vitejs.dev/)

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the provided local URL in your browser.

## How to Use

1. Click **UNMUTE** to enable the procedural audio.
2. Drag and drop or browse to upload an image.
3. Wait as the turnstile spins and the scene is constructed.
4. Walk around using WASD. 
5. Write a personal note on the placard to cement the memory.
6. Return to the lobby to upload more photos to build out your museum.

## License

MIT
