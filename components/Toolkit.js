'use client';
import portfolioData from '@/data/portfolio.json';
import Icon from '@/components/Icons';

export const skillDetails = {
  'Python': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg', sub: 'General Purpose' },
  'SQL': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azuresqldatabase/azuresqldatabase-original.svg', sub: 'Data Query' },
  'JavaScript': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg', sub: 'Interactivity' },
  'HTML/CSS': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg', sub: 'Web Structure' },
  'LangGraph': { icon: 'https://avatars.githubusercontent.com/u/126733545?s=200&v=4', sub: 'Agentic Workflows' },
  'LangChain': { icon: 'https://avatars.githubusercontent.com/u/126733545?s=200&v=4', sub: 'LLM Orchestration' },
  'LangSmith': { icon: 'https://avatars.githubusercontent.com/u/126733545?s=200&v=4', sub: 'LLM Observability' },
  'LangServe': { icon: 'https://avatars.githubusercontent.com/u/126733545?s=200&v=4', sub: 'Deployment' },
  'LLaMA 3': { icon: 'https://cdn.simpleicons.org/meta/0668E1', sub: 'Open Weights LLM' },
  'Groq': { icon: '/static/assets/images/groq.webp', sub: 'Inference Engine' },
  'HuggingFace': { icon: 'https://cdn.simpleicons.org/huggingface', sub: 'Model Hub' },
  'TensorFlow': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tensorflow/tensorflow-original.svg', sub: 'Deep Learning' },
  'PyTorch': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg', sub: 'Deep Learning' },
  'Scikit-learn': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/scikitlearn/scikitlearn-original.svg', sub: 'Machine Learning' },
  'OpenCV': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/opencv/opencv-original.svg', sub: 'Computer Vision' },
  'YOLOv11': { icon: 'https://cdn.simpleicons.org/ultralytics', sub: 'Object Detection' },
  'Deepgram': { icon: '/static/assets/images/deepgram.webp', sub: 'Speech to Text' },
  'MLflow': { icon: 'https://cdn.simpleicons.org/mlflow/0194E2', sub: 'Experiment Tracking' },
  'DagsHub': { icon: 'https://dagshub.com/favicon.ico', sub: 'Data Version Control' },
  'Docker': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg', sub: 'Containerization' },
  'GitHub Actions': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/githubactions/githubactions-original.svg', sub: 'CI/CD' },
  'n8n': { icon: 'https://cdn.simpleicons.org/n8n/EA4B71', sub: 'Workflow Automation' },
  'FastAPI': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg', sub: 'Web Framework' },
  'Flask': { icon: 'https://cdn.simpleicons.org/flask/000000', sub: 'Microframework' },
  'Pandas': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pandas/pandas-original.svg', sub: 'Data Manipulation' },
  'NumPy': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/numpy/numpy-original.svg', sub: 'Numerical Computing' },
  'Matplotlib': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/matplotlib/matplotlib-original.svg', sub: 'Data Visualization' },
  'Seaborn': { icon: 'https://seaborn.pydata.org/_static/logo-mark-lightbg.svg', sub: 'Statistical Viz' },
  'Plotly': { icon: 'https://cdn.simpleicons.org/plotly/3F4F75', sub: 'Interactive Viz' },
  'PostgreSQL': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg', sub: 'Relational DB' },
  'SQLite': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/sqlite/sqlite-original.svg', sub: 'Embedded DB' },
  'Pinecone': { icon: 'pinecone_svg', sub: 'Vector Database' },
  'FAISS': { icon: 'https://cdn.simpleicons.org/meta/0668E1', sub: 'Vector Similarity' },
  'Qdrant': { icon: 'https://qdrant.tech/img/qdrant-logo.svg', sub: 'Vector Database' },
  'AWS S3': { icon: 'https://upload.wikimedia.org/wikipedia/commons/b/bc/Amazon-S3-Logo.svg', sub: 'Object Storage' },
  'AWS': { icon: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg', sub: 'Cloud Platform' },
  'Azure': { icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azure/azure-original.svg', sub: 'Cloud Platform' },
  'FHIR R4': { icon: 'https://hl7.org/fhir/assets/images/fhir-logo-www.png', sub: 'Healthcare Standard' }
};

export function SkillIcon({ name, size = 18 }) {
  const details = skillDetails[name];
  if (!details) return <span className="sk-fallback">{name.slice(0, 2)}</span>;
  if (details.icon === 'pinecone_svg') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#0e1116" />
        <path d="M12 6v12M8 9l4-3 4 3M8 14l4-3 4 3" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <img
      src={details.icon}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size, objectFit: 'contain' }}
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden';
      }}
    />
  );
}

const groups = [
  { label: 'Agents & LLMs', icon: 'agents', items: ['LangGraph', 'LangChain', 'LangSmith', 'LLaMA 3', 'Groq', 'HuggingFace', 'Deepgram'] },
  { label: 'ML & Vision', icon: 'eye', items: ['PyTorch', 'TensorFlow', 'Scikit-learn', 'OpenCV', 'YOLOv11'] },
  { label: 'MLOps & Backend', icon: 'rocket', items: ['FastAPI', 'Docker', 'MLflow', 'DagsHub', 'GitHub Actions', 'n8n', 'Flask'] },
  { label: 'Data, Vectors & Cloud', icon: 'database', items: ['Python', 'SQL', 'Pandas', 'PostgreSQL', 'Pinecone', 'Qdrant', 'FAISS', 'AWS', 'Azure', 'FHIR R4'] },
];

export default function Toolkit() {
  const all = new Set(Object.values(portfolioData.skills).flat());
  return (
    <div className="toolkit">
      {groups.map((g) => (
        <div key={g.label} className="tk-group">
          <div className="tk-head">
            <Icon name={g.icon} size={16} /> {g.label}
          </div>
          <div className="skill-list">
            {g.items.filter((s) => all.has(s)).map((s) => (
              <span key={s} className="skill-pill" title={skillDetails[s]?.sub || s}>
                <span className="sk-ico">
                  <SkillIcon name={s} />
                </span>
                {s}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
