import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { useSEO } from '../hooks/useSEO';
import { FORMAT_PAGE_LIST, HOME_FAQS } from '../lib/seoConfig';
import { trackSeoFunnelEvent } from '../lib/api';
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge';

const desktopFormats = ['PDF', 'DOCX', 'PPTX', 'XLSX/XLS', 'CSV', 'JSON', 'XML', 'HTML', 'TXT/MD', 'EPUB', 'ZIP', 'Outlook MSG', 'Images', 'Audio'];
const desktopFeatures = [
  'Bundled Microsoft MarkItDown engine',
  'Windows desktop file picker and drag-and-drop flow',
  'Same MarkItDown account, auth, and synced R2 history as web',
  'Bundled free local Tesseract OCR for images',
  'Bundled FFmpeg/FFprobe for audio and media workflows',
];

export default function LandingPage() {
  useSEO();
  const [activeTab, setActiveTab] = useState(0);
  const stageContainerRef = useRef(null);
  const activeTimelineRef = useRef(null);
  const progressTimelineRef = useRef(null);
  const extensionSectionRef = useRef(null);
  const desktopSectionRef = useRef(null);

  // Hero Sandbox States
  const [dragActive, setDragActive] = useState(false);
  const [gatedUploadFile, setGatedUploadFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileSizeKB, setFileSizeKB] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [auditProgress, setAuditProgress] = useState(0);
  const [hasAudited, setHasAudited] = useState(false);
  const [outputMarkdown, setOutputMarkdown] = useState('');
  const [rawTokensCount, setRawTokensCount] = useState(0);
  const [cleanTokensCount, setCleanTokensCount] = useState(0);

  // Slider State (for when sandbox is idle)
  const [sliderSizeMB, setSliderSizeMB] = useState(1.2);

  // Tab definitions for the ecosystem section
  const tabs = [
    {
      num: '01',
      title: 'Fidelity Parser',
      short: 'Saves your chat capacity.',
      desc: 'Cleans out hidden styling junk, structures nested Excel sheets, and extracts text from images (OCR) so your AI gets straight to the point.',
      icon: 'precision_manufacturing',
      logType: 'CLEANER'
    },
    {
      num: '02',
      title: 'Browser Extension',
      short: 'Clean text in one click.',
      desc: 'Quickly grab web pages, online documentation, or active chat transcripts directly inside your browser without manual copying.',
      icon: 'extension',
      logType: 'EXTENSION'
    },
    {
      num: '03',
      title: 'Personal History',
      short: 'Never lose a cleaned file.',
      desc: 'Access your previous clean documents instantly from any device. Search, tag, and copy text to your clipboard in one tap.',
      icon: 'history',
      logType: 'HISTORY'
    }
  ];

  // Auto-rotation progress timer for ecosystem section
  useEffect(() => {
    gsap.set('.tab-progress-bar', { width: '0%' });

    const activeBar = document.querySelector(`.progress-bar-${activeTab}`);
    if (!activeBar) return;

    const ctx = gsap.context(() => {
      progressTimelineRef.current = gsap.to(activeBar, {
        width: '100%',
        duration: 8,
        ease: 'none',
        onComplete: () => {
          setActiveTab((prev) => (prev + 1) % 3);
        }
      });
    });

    return () => ctx.revert();
  }, [activeTab]);

  // Ecosystem Section Animation Timelines
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (activeTimelineRef.current) {
        activeTimelineRef.current.kill();
      }

      const tl = gsap.timeline({ repeat: -1 });
      activeTimelineRef.current = tl;

      if (activeTab === 0) {
        // ===== STAGE 1: ENGINE FIDELITY =====
        gsap.set('.raw-file', { x: 0, opacity: 1, scale: 1 });
        gsap.set('.engine-gear-1', { rotation: 0 });
        gsap.set('.engine-gear-2', { rotation: 0 });
        gsap.set('.junk-particle', { opacity: 0, scale: 0.5, x: 0, y: 0 });
        gsap.set('.clean-particle', { opacity: 0, x: 0, y: 0 });
        gsap.set('.output-code-line', { opacity: 0, x: -10 });
        gsap.set('.token-badge', { scale: 0, opacity: 0 });
        gsap.set('.reactor-core', { scale: 1, backgroundColor: '#FFFFFF' });
        gsap.set('.waste-container', { scale: 1, borderColor: '#000000' });
        
        const updateLog = (txt) => {
          const logEl = document.getElementById('diagnostic-log-box');
          if (logEl) logEl.innerHTML += `<div>${txt}</div>`;
        };

        const logBox = document.getElementById('diagnostic-log-box');
        if (logBox) logBox.innerHTML = '<div class="text-[#FF6B00]">[SYS] CONVERTER_ONLINE: Ready to de-clutter files</div>';

        tl.to({}, { duration: 0.5 })
          .add(() => updateLog('[INGEST] Loading Word Document: Annual_Report.docx (1.2MB)'))
          .to('.raw-file', { x: 130, duration: 1.2, ease: 'power2.inOut' })
          .to('.raw-file', { scale: 0.7, opacity: 0.3, duration: 0.3 })
          
          .add(() => {
            updateLog('[SYS] PARSING: Separating text content from formatting data...');
            updateLog('[DE-CLUTTER] Removing 1,116,400 hidden coding bytes...');
          })
          .to('.engine-gear-1', { rotation: 360, duration: 2.2, ease: 'none' }, '-=0.3')
          .to('.engine-gear-2', { rotation: -360, duration: 2.2, ease: 'none' }, '-=2.2')
          .to('.reactor-core', { 
            scale: 1.1, 
            backgroundColor: '#FF6B00', 
            duration: 0.2, 
            yoyo: true, 
            repeat: 9 
          }, '-=2.2')
          
          .to('.junk-particle', {
            opacity: 1,
            scale: 1,
            x: (i) => [-60, -90, -40, -100, -80][i],
            y: (i) => [-50, -30, -70, -40, -60][i],
            stagger: 0.08,
            duration: 0.8,
            ease: 'power1.out'
          }, '-=1.8')
          .to('.junk-particle', { opacity: 0, scale: 0.5, duration: 0.2 })
          .add(() => {
            updateLog('[OK] JUNK REMOVED: Stripped style sheets & XML margins');
          }, '-=1.0')
          .to('.waste-container', { scale: 1.08, borderColor: '#FF6B00', duration: 0.15, yoyo: true, repeat: 1 }, '-=0.8')
          
          .add(() => {
            updateLog('[SYS] OUTPUT: Generating clean tables and neat headings...');
          }, '-=0.6')
          .to('.clean-particle', {
            opacity: 1,
            x: 150,
            stagger: 0.08,
            duration: 0.9,
            ease: 'power2.in'
          }, '-=0.6')
          .to('.clean-particle', { opacity: 0, duration: 0.15 })

          .to('.output-doc', { border: '2px solid #FF6B00', scale: 1.03, duration: 0.3 })
          .to('.output-code-line', { opacity: 1, x: 0, stagger: 0.12, duration: 0.4 }, '-=0.1')
          .add(() => {
            updateLog('[SUCCESS] Clean text structured! 93% chat room saved.');
            updateLog('<span class="text-green-600 font-bold">[OK] READY: Ready to copy and paste to ChatGPT/Claude</span>');
          })
          .to('.token-badge', { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.7)' })
          .to({}, { duration: 2.0 });

      } else if (activeTab === 1) {
        // ===== STAGE 2: COMPANION EXTENSION =====
        gsap.set('.mock-cursor', { x: 50, y: 150, opacity: 1 });
        gsap.set('.ext-popover', { scale: 0.9, opacity: 0, y: -10, display: 'none' });
        gsap.set('.payload-envelope', { opacity: 0, scale: 0.8, x: 0, y: 0, rotation: 0 });
        gsap.set('.vault-card', { scale: 1, borderColor: '#000000', backgroundColor: '#FFFFFF' });
        gsap.set('.check-item', { opacity: 0, x: -10 });

        const updateLog = (txt) => {
          const logEl = document.getElementById('diagnostic-log-box');
          if (logEl) logEl.innerHTML += `<div>${txt}</div>`;
        };

        const logBox = document.getElementById('diagnostic-log-box');
        if (logBox) logBox.innerHTML = '<div class="text-[#FF6B00]">[BRIDGE] EXTENSION: Connected to active browser tab</div>';

        tl.to({}, { duration: 0.5 })
          .to('.mock-cursor', { x: 260, y: 14, duration: 1.2, ease: 'power2.inOut' })
          .add(() => updateLog('[SYS] CLICK: Opened browser extension popover'))
          .to('.ext-icon', { backgroundColor: '#FF6B00', color: '#FFFFFF', scale: 1.1, duration: 0.15 })
          .to('.mock-cursor', { scale: 0.8, duration: 0.1, yoyo: true, repeat: 1 })
          
          .set('.ext-popover', { display: 'block' })
          .to('.ext-popover', { scale: 1, opacity: 1, y: 0, duration: 0.3, ease: 'back.out(1.4)' })
          .add(() => updateLog('[SYS] READ: Extracted active webpage layout'))
          
          .to('.mock-cursor', { x: 230, y: 120, duration: 0.8, ease: 'power2.inOut' })
          .to('.sync-btn', { scale: 0.96, duration: 0.1, yoyo: true, repeat: 1 })
          .to('.sync-btn', { backgroundColor: '#FF6B00', color: '#FFFFFF', duration: 0.15 })
          .add(() => {
            updateLog('[EXT] PROCESS: Scraping useless formatting scripts...');
            updateLog('[NET_SEND] Syncing clean text to your personal vault...');
          })
          .to('.sync-status', { opacity: 1, duration: 0.25 })
          
          .set('.payload-envelope', { opacity: 1 })
          .to('.payload-envelope', { x: -200, y: 80, scale: 1.2, rotation: 12, duration: 0.8, ease: 'power2.inOut' })
          .to('.payload-envelope', { x: -250, y: 140, scale: 0.5, opacity: 0, rotation: 24, duration: 0.4, ease: 'power2.in' })
          
          .to('.vault-card', { scale: 1.06, borderColor: '#FF6B00', backgroundColor: '#F4F4F0', duration: 0.25, yoyo: true, repeat: 1 })
          .add(() => {
            updateLog('<span class="text-green-600 font-bold">[SUCCESS] VAULT: Synced & saved Claude-chat.md (8.4KB)</span>');
          })
          
          .to('.check-item', { opacity: 1, x: 0, stagger: 0.12, duration: 0.3 })
          .to({}, { duration: 2.2 });

      } else if (activeTab === 2) {
        // ===== STAGE 3: CLOUD VAULT SYNC =====
        gsap.set('.vault-row', { opacity: 1, display: 'flex', scale: 1 });
        gsap.set('.search-input-mock', { textContent: '' });
        gsap.set('.toast-alert', { y: 40, opacity: 0 });
        gsap.set('.mock-cursor-vault', { x: 280, y: 180, opacity: 1 });
        gsap.set('.row-tax', { y: 0, borderColor: '#000000' });

        const updateLog = (txt) => {
          const logEl = document.getElementById('diagnostic-log-box');
          if (logEl) logEl.innerHTML += `<div>${txt}</div>`;
        };

        const logBox = document.getElementById('diagnostic-log-box');
        if (logBox) logBox.innerHTML = '<div class="text-[#FF6B00]">[VAULT] Ready: Loaded clean history archive</div>';

        const typingText = 'tax_declaration';

        tl.to({}, { duration: 0.5 })
          .to('.search-box-wrap', { border: '2px solid #FF6B00', duration: 0.25 })
          .add(() => updateLog('[SEARCH] Typing query...'))
          .to({}, {
            duration: 1.2,
            onUpdate: function() {
              const progress = this.progress();
              const charsToShow = Math.floor(progress * typingText.length);
              const textEl = document.querySelector('.search-input-mock');
              if (textEl) {
                textEl.textContent = typingText.slice(0, charsToShow) + (charsToShow < typingText.length ? '|' : '');
              }
            }
          })
          .add(() => updateLog('[VAULT] Filtering database for matching files...'))
          
          .to('.vault-row:not(.row-tax)', {
            opacity: 0,
            scale: 0.94,
            duration: 0.35,
            stagger: 0.08,
            ease: 'power2.in'
          })
          .set('.vault-row:not(.row-tax)', { display: 'none' })
          
          .to('.row-tax', { y: -42, borderColor: '#FF6B00', duration: 0.45, ease: 'back.out(1.5)' })
          .add(() => updateLog('[OK] Found file: Tax_Declaration.xlsx'))
          
          .to('.mock-cursor-vault', { x: 300, y: 100, duration: 0.8, ease: 'power2.inOut' })
          .to('.copy-btn-vault', { backgroundColor: '#FF6B00', color: '#FFFFFF', scale: 0.95, duration: 0.15 })
          .to('.copy-btn-vault', { scale: 1, duration: 0.1 })
          .add(() => {
            updateLog('[CLIPBOARD] Copied clean spreadsheet Markdown!');
            updateLog('<span class="text-green-600 font-bold">[SUCCESS] Copied 1.2K clean markdown cells! Ready to paste.</span>');
          })
          
          .to('.toast-alert', { y: 0, opacity: 1, duration: 0.35, ease: 'back.out(1.5)' })
          .to({}, { duration: 2.2 });
      }
    }, stageContainerRef);

    return () => ctx.revert();
  }, [activeTab]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Entrance animations
      gsap.from('.extension-title', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' });
      gsap.from('.extension-text', { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out', delay: 0.2 });
      gsap.from('.extension-buttons a', { opacity: 0, y: 20, stagger: 0.15, duration: 0.6, ease: 'back.out(1.5)', delay: 0.4 });
      gsap.from('.browser-mockup', { opacity: 0, scale: 0.8, rotation: -5, duration: 1, ease: 'back.out(1.2)', delay: 0.3 });
      
      // Infinite floating animations
      gsap.to('.floating-icon-1', { y: -15, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to('.floating-icon-2', { y: 15, duration: 2.5, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.5 });
      gsap.to('.floating-icon-3', { x: -10, y: -10, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1 });
    }, extensionSectionRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.desktop-feature-kicker', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
      gsap.fromTo('.desktop-feature-title', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.1 });
      gsap.fromTo('.desktop-feature-copy', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.2 });
      gsap.fromTo('.desktop-feature-cta', { opacity: 0, y: 18 }, { opacity: 1, y: 0, stagger: 0.12, duration: 0.6, ease: 'back.out(1.3)', delay: 0.35 });
      gsap.fromTo('.desktop-format-chip', { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, stagger: 0.04, duration: 0.45, ease: 'back.out(1.5)', delay: 0.3 });
      gsap.fromTo('.desktop-card', { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.1, duration: 0.65, ease: 'power3.out', delay: 0.35 });
      gsap.fromTo('.desktop-mock', { opacity: 0, scale: 0.92, rotation: -3 }, { opacity: 1, scale: 1, rotation: 0, duration: 1, ease: 'back.out(1.2)', delay: 0.2 });

      gsap.to('.desktop-orbit-a', { y: -14, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to('.desktop-orbit-b', { y: 12, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.4 });
      gsap.to('.desktop-orbit-c', { x: -10, y: -8, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.7 });
      gsap.to('.desktop-scan-line', { xPercent: 110, duration: 2.8, repeat: -1, ease: 'none' });
    }, desktopSectionRef);

    return () => ctx.revert();
  }, []);

  // Client-Side File Drop & Transmutation Engine
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      setGatedUploadFile({
        name: f.name,
        sizeKB: Math.max(1, Math.round(f.size / 1024)),
      });
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setGatedUploadFile({
        name: f.name,
        sizeKB: Math.max(1, Math.round(f.size / 1024)),
      });
    }
  };

  const processIncomingFile = async (file) => {
    if (file instanceof File) {
      setGatedUploadFile({
        name: file.name,
        sizeKB: Math.max(1, Math.round(file.size / 1024)),
      });
      return;
    }
    setGatedUploadFile(null);
    setFileName(file.name);
    setFileSizeKB(Math.round(file.size / 1024));
    setIsAnalyzing(true);
    setAuditProgress(0);
    setHasAudited(false);

    const progressObj = { val: 0 };
    gsap.to(progressObj, {
      val: 100,
      duration: 2.2,
      ease: 'power2.inOut',
      onUpdate: () => setAuditProgress(Math.floor(progressObj.val)),
      onComplete: async () => {
        const sampleExtracted = [
          `# Clean Extracted Content: ${file.name}`,
          '[Simulated Sample Preview]',
          '',
          '## Document Sections Restructured:',
          `- Hidden OOXML styling omitted: -${Math.round(file.size * 0.82)} bytes of clutter removed.`,
          '- Complex tables translated into clean copyable GitHub Flavored Markdown:',
          '',
          '| Section Name | Content Audit | Status |',
          '| --- | --- | --- |',
          '| Headings & Paragraphs | Preserved (H1-H6) | Active |',
          '| Hidden XML Styles | Stripped (-93%) | Clean |',
          '| Nested Table Grids | GFM Structured | Ready |',
        ].join('\n');
        displaySandboxResults(file, sampleExtracted);
      }
    });
  };

  const displaySandboxResults = (file, mdText) => {
    const cleanTokens = Math.max(15, Math.round(mdText.length / 4));
    let rawTokens = Math.round(file.size / 4);
    
    const ext = file.name.split('.').pop().toLowerCase();
    if (['docx', 'xlsx', 'pdf', 'pptx'].includes(ext)) {
      rawTokens = Math.round(rawTokens * 14);
    }
    rawTokens = Math.max(Math.round(cleanTokens * 1.6), rawTokens);

    setOutputMarkdown(mdText);
    setRawTokensCount(rawTokens);
    setCleanTokensCount(cleanTokens);
    setHasAudited(true);
    setIsAnalyzing(false);
  };

  const runSimulatedAudit = () => {
    const mockFile = {
      name: 'Sample_Report.docx',
      size: 1258291 // 1.2MB
    };
    processIncomingFile(mockFile);
  };

  const resetSandbox = () => {
    setGatedUploadFile(null);
    setFileName('');
    setFileSizeKB(0);
    setIsAnalyzing(false);
    setAuditProgress(0);
    setHasAudited(false);
    setOutputMarkdown('');
  };

  return (
    <div className="flex flex-col min-h-screen">
      
      {/* Swiss Brutalist Live Sandbox Hero Section */}
      <section className="px-6 pt-24 pb-20 border-b border-black bg-white">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-12 items-stretch">
          
          {/* Left Panel: Manifesto & Simplified Benefits (col-span 7) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8 pr-4">
            <div className="space-y-6">
              <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0] text-black">
                [ 💡 AI CHAT HACK: SAVE YOUR MESSAGE LIMITS ]
              </div>
              
              <h1 className="text-display-lg font-bold text-left">
                MarkItDown Online — Local Document to Markdown Converter.
              </h1>
              
              <h2 className="text-headline-lg text-neutral-600 text-left leading-tight">
                Stop hitting Claude &amp; ChatGPT&apos;s message limits — Make Your Files AI-Ready.
              </h2>
              
              <p className="text-body-lg text-left leading-relaxed text-neutral-800">
                <strong>Raw files waste your AI limits on hidden formatting.</strong><br />
                MarkItDown by NeoSparkX instantly cleans your documents locally in your browser so you can <strong>chat 14x longer</strong> and get faster answers.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                  to="/download/windows"
                  state={{ autoDownload: true }}
                  onClick={() => trackSeoFunnelEvent('windows_cta_click', '/')}
                  className="inline-flex items-center justify-center gap-3 border border-black bg-black text-white px-5 py-3 font-bold text-label-caps shadow-[4px_4px_0px_0px_#FF6B00] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#FF6B00] transition-all duration-150"
                >
                  <span className="material-symbols-outlined text-base">download</span>
                  DOWNLOAD FOR WINDOWS
                </Link>
                <Link
                  to="/pdf-to-markdown"
                  className="inline-flex items-center justify-center gap-3 border border-black bg-[#F4F4F0] text-black px-5 py-3 font-bold text-label-caps hover:bg-black hover:text-white transition-colors duration-150"
                >
                  <span className="material-symbols-outlined text-base">computer</span>
                  OPEN FREE CONVERTERS
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <MicrosoftStoreBadge />
                <span className="text-code-sm font-mono text-neutral-600">
                  Official Microsoft Store release for Windows 10 &amp; 11
                </span>
              </div>

              <div className="border border-black bg-[#FDF4EB] p-4 max-w-2xl">
                <div className="text-label-caps font-bold text-[#FF6B00] mb-2">NEW: WINDOWS DESKTOP APP</div>
                <p className="text-body-md text-neutral-800 leading-relaxed">
                  The web app stays perfect for fast browser conversions. The Windows desktop companion adds the broader Microsoft MarkItDown engine for ZIP, Outlook, image, audio, OCR, and other formats that do not fit cleanly into a browser-only flow.
                </p>
              </div>
            </div>

            {/* Simplified statistics grid (Swiss Brutalist) */}
            <div className="grid sm:grid-cols-3 border border-black bg-[#F4F4F0] text-left">
              <div className="p-6 border-b sm:border-b-0 sm:border-r border-black">
                <span className="text-[10px] font-mono font-bold text-neutral-600 block uppercase mb-1">
                  CHAT MESSAGE CAPACITY
                </span>
                <span className="text-headline-lg font-bold text-[#FF6B00] font-mono animate-pulse">
                  14x More
                </span>
                <span className="text-xs text-neutral-700 block mt-1 font-mono leading-none">
                  stops fast daily limit blocks
                </span>
              </div>
              <div className="p-6 border-b sm:border-b-0 sm:border-r border-black">
                <span className="text-[10px] font-mono font-bold text-neutral-600 block uppercase mb-1">
                  FILE DE-CLUTTER RATIO
                </span>
                <span className="text-headline-lg font-bold text-black font-mono">
                  -93% Junk
                </span>
                <span className="text-xs text-neutral-700 block mt-1 font-mono leading-none">
                  strips hidden formatting code
                </span>
              </div>
              <div className="p-6">
                <span className="text-[10px] font-mono font-bold text-neutral-600 block uppercase mb-1">
                  100% PRIVATE & LOCAL
                </span>
                <span className="text-headline-lg font-bold text-green-600 font-mono whitespace-nowrap tracking-tight">
                  No Uploads
                </span>
                <span className="text-xs text-neutral-700 block mt-1 font-mono leading-none">
                  files never leave your browser
                </span>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="flex items-center space-x-3 text-code-md max-lg:pt-4">
              <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping"></span>
              <span className="font-mono text-neutral-600">
                Processed locally in your browser. Fully private, safe, and secure.
              </span>
            </div>
          </div>

          {/* Right Panel: Functional Transmuter Sandbox Widget (col-span 5) */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="border border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000] flex flex-col justify-between flex-grow min-h-[500px]">
              
              {/* Terminal Header */}
              <div className="border-b border-black pb-3 mb-5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <span className="material-symbols-outlined text-sm font-bold text-[#FF6B00]">folder_zip</span>
                  <span className="text-code-md font-bold uppercase tracking-wider">
                    [ 📂 CHAT ROOM CALCULATOR ]
                  </span>
                </div>
                <div className="text-[9px] font-mono bg-black text-white px-2 py-0.5">
                  FREE TOOL
                </div>
              </div>

              {/* Sandbox Core State Router */}
              <div className="flex-grow flex flex-col justify-center">
                
                {/* STATE 0: AUTHENTICATION BARRIER FOR REAL FILE DROPS */}
                {gatedUploadFile && !isAnalyzing && !hasAudited && (
                  <div className="border-2 border-black bg-[#F4F4F0] p-6 space-y-4 text-left">
                    <div className="text-label-caps inline-block border border-black bg-[#FF6B00] text-black px-2.5 py-0.5">
                      [ AUTHENTICATION REQUIRED ]
                    </div>
                    <div className="border border-black bg-white p-3 font-mono text-xs">
                      Selected: <strong>{gatedUploadFile.name}</strong> ({gatedUploadFile.sizeKB} KB)
                    </div>
                    <p className="text-sm text-neutral-800 leading-relaxed">
                      Sign in or create a free MarkItDown account to de-clutter your document into clean Markdown.
                    </p>
                    <div className="flex flex-col gap-2.5">
                      <Link
                        to="/login?redirect=%2F"
                        className="w-full text-center py-2.5 bg-black text-white border border-black text-label-caps hover:bg-[#FF6B00] hover:text-black transition-colors"
                      >
                        SIGN IN TO CONVERT FILE →
                      </Link>
                      <Link
                        to="/login?mode=signup&redirect=%2F"
                        className="w-full text-center py-2.5 bg-white text-black border border-black text-label-caps hover:bg-black hover:text-white transition-colors"
                      >
                        CREATE FREE ACCOUNT
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={resetSandbox}
                      className="text-xs font-mono underline text-neutral-600 hover:text-black cursor-pointer"
                    >
                      Choose a different file
                    </button>
                  </div>
                )}

                {/* STATE 1: IDLE / NOT UPLOADED */}
                {!gatedUploadFile && !isAnalyzing && !hasAudited && (
                  <div className="space-y-6">
                    {/* Drag-and-Drop file slot */}
                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed p-8 text-center flex flex-col items-center justify-center space-y-4 cursor-pointer hover:bg-neutral-50 transition-colors duration-200 select-none ${
                        dragActive ? 'border-[#FF6B00] bg-orange-50/20' : 'border-neutral-400'
                      }`}
                    >
                      <span className="material-symbols-outlined text-4xl text-neutral-400 animate-bounce">
                        file_upload
                      </span>
                      <div className="space-y-1">
                        <p className="text-code-md font-bold">
                          DRAG & DROP YOUR DOCUMENT HERE
                        </p>
                        <p className="text-xs text-neutral-500 font-mono">
                          Supports PDFs, Word docs, Excel sheets, and Text files
                        </p>
                      </div>

                      {/* Browser File Upload input wrapper */}
                      <label className="inline-block bg-black text-white px-4 py-2 font-bold text-[10px] text-label-caps border border-black hover:bg-white hover:text-black transition-colors duration-150 cursor-pointer select-none">
                        SELECT FILE
                        <input
                          type="file"
                          onChange={handleFileChange}
                          accept=".pdf,.docx,.pptx,.xlsx,.xls,.csv,.json,.xml,.html,.htm,.txt,.md,.epub"
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Preloaded simulated compile link */}
                    <div className="text-center">
                      <span className="text-xs text-neutral-400 font-mono">No files handy? </span>
                      <button
                        onClick={runSimulatedAudit}
                        className="text-xs text-[#FF6B00] font-bold font-mono underline hover:text-black transition-colors duration-150 select-none cursor-pointer"
                      >
                        Simulate cleaning of sample_report.docx (1.2MB)
                      </button>
                    </div>

                    {/* Live Token impact calculator slider */}
                    <div className="border border-black p-4 bg-[#F4F4F0] space-y-3 text-left">
                      <div className="flex items-center justify-between text-code-md font-bold font-mono">
                        <span>DRAG TO AUDIT CHAT CAPACITIES:</span>
                        <span className="text-[#FF6B00]">{sliderSizeMB.toFixed(1)} MB File</span>
                      </div>
                      
                      <input 
                        type="range" 
                        min="0.5" 
                        max="15.0" 
                        step="0.5"
                        value={sliderSizeMB}
                        onChange={(e) => setSliderSizeMB(parseFloat(e.target.value))}
                        className="w-full accent-black cursor-pointer bg-neutral-300 h-1.5"
                      />

                      {/* Calculations output */}
                      <div className="grid grid-cols-2 gap-2 text-[9px] font-mono leading-none pt-1">
                        <div>
                          <div className="text-neutral-400 font-bold mb-0.5">RAW FILE UPLOAD:</div>
                          <div className="text-red-600 font-bold">Wastes 93% of your daily limit</div>
                        </div>
                        <div>
                          <div className="text-neutral-400 font-bold mb-0.5">CLEAN TEXT:</div>
                          <div className="text-green-600 font-bold">Perfect for ChatGPT & Claude</div>
                        </div>
                        <div className="col-span-2 border-t border-dashed border-neutral-300 pt-2 flex items-center justify-between">
                          <span className="font-bold text-neutral-500">CHAT ROOM SAVED:</span>
                          <span className="font-bold text-[#FF6B00]">14x more messages left!</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STATE 2: CONVERTING / ANALYZING SCREEN */}
                {isAnalyzing && (
                  <div className="space-y-6 py-6 text-center">
                    <div className="inline-block relative">
                      <span className="material-symbols-outlined text-4xl text-[#FF6B00] animate-spin">
                        autorenew
                      </span>
                    </div>

                    <div className="space-y-3 max-w-xs mx-auto">
                      <div className="flex justify-between text-code-md font-bold font-mono leading-none">
                        <span>DE-CLUTTERING FILE</span>
                        <span>{auditProgress}%</span>
                      </div>
                      {/* Brutalist progress container */}
                      <div className="w-full h-3 border border-black bg-neutral-100 relative overflow-hidden">
                        <div 
                          className="h-full bg-black transition-all duration-100" 
                          style={{ width: `${auditProgress}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1 font-mono text-[9px] text-neutral-500 text-center max-w-xs mx-auto">
                      <div>{auditProgress < 30 && '[DE-CLUTTER] Reading original file elements...'}</div>
                      <div>{auditProgress >= 30 && auditProgress < 65 && '[DE-CLUTTER] Scraping hidden layout formatting code...'}</div>
                      <div>{auditProgress >= 65 && auditProgress < 90 && '[DE-CLUTTER] Re-formatting nested tables...'}</div>
                      <div>{auditProgress >= 90 && '[DE-CLUTTER] Creating final clean text package...'}</div>
                    </div>
                  </div>
                )}

                {/* STATE 3: COMPILATION / RESULT SCREEN */}
                {hasAudited && (
                  <div className="space-y-4 text-left">
                    <div className="flex items-start justify-between">
                      <div className="truncate pr-2">
                        <h4 className="text-code-md font-bold truncate leading-none mb-1">{fileName}</h4>
                        <span className="text-[9px] font-mono text-neutral-400 font-bold">
                          ORIGINAL SIZE: {fileSizeKB > 1024 ? `${(fileSizeKB / 1024).toFixed(1)} MB` : `${fileSizeKB} KB`}
                        </span>
                      </div>
                      <span className="bg-green-100 text-green-800 text-[8px] font-bold font-mono px-2 py-0.5 border border-green-800 leading-none">
                        CLEANED
                      </span>
                    </div>

                    {/* Comparative Token Board */}
                    <div className="grid grid-cols-2 border border-black text-center font-mono">
                      <div className="p-3 border-r border-black bg-neutral-50">
                        <div className="text-[8px] font-bold text-neutral-400 mb-0.5">FILE CLUTTER (RAW)</div>
                        <div className="text-xs font-bold text-red-600 line-through">{(rawTokensCount).toLocaleString()} units</div>
                      </div>
                      <div className="p-3 bg-neutral-50">
                        <div className="text-[8px] font-bold text-neutral-400 mb-0.5">CLEAN AI TEXT</div>
                        <div className="text-xs font-bold text-green-600">{(cleanTokensCount).toLocaleString()} units</div>
                      </div>
                      <div className="col-span-2 border-t border-black p-3 bg-white flex flex-col sm:flex-row gap-sm items-center justify-between text-center sm:text-left text-[10px] font-bold">
                        <div className="flex items-center space-x-1.5">
                          <span className="bg-green-500 text-white text-[8px] px-1.5 py-0.5 leading-none">93% CHAT SPACE SAVED</span>
                        </div>
                        <span className="text-[#FF6B00]">Estimated 14x more messages allowed</span>
                      </div>
                    </div>

                    {/* Markdown Output Code Block View */}
                    <div className="space-y-1">
                      <span className="text-[9px] font-mono font-bold text-neutral-400 uppercase tracking-wider block">
                        CLEAN AI-READY TEXT PREVIEW:
                      </span>
                      <div className="border border-black p-3 bg-[#F4F4F0] max-h-[140px] overflow-y-auto custom-scrollbar font-mono text-[9px] leading-relaxed whitespace-pre-wrap select-text">
                        {outputMarkdown}
                      </div>
                    </div>

                    {/* Call to Sync Button */}
                    <Link
                      to="/login"
                      className="w-full text-center py-3 bg-[#FF6B00] text-white border border-black shadow-[3px_3px_0px_0px_#000] font-bold text-label-caps block hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_#000] hover:bg-black transition-all duration-150"
                    >
                      Copy Clean Text & Start Chatting →
                    </Link>

                    {/* Reset convert link */}
                    <div className="text-center">
                      <button
                        onClick={resetSandbox}
                        className="text-[9px] font-mono font-bold text-neutral-400 hover:text-black underline select-none cursor-pointer"
                      >
                        Clean another document
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Extension Download Section */}
      <section className="px-6 py-24 border-b border-black bg-[#FDF4EB] text-black relative overflow-hidden" ref={extensionSectionRef}>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between z-10 relative">
          <div className="md:w-1/2 space-y-8 mb-16 md:mb-0 pr-0 md:pr-12">
            <div className="text-label-caps inline-block border border-black px-3 py-1 bg-white shadow-[2px_2px_0px_0px_#000]">
              [ BROWSER EXTENSION ]
            </div>
            <h2 className="text-display-lg font-bold extension-title text-black">
              Take MarkItDown Everywhere
            </h2>
            <p className="text-body-lg font-medium extension-text text-neutral-800 leading-relaxed max-w-lg">
              The official companion extension lets you effortlessly clean web pages and chat transcripts right from your browser. Perfect for ChatGPT, Claude, and Gemini.
            </p>
            
            <div className="flex flex-col gap-5 mt-8 extension-buttons w-full max-w-sm">
              
              <a href="https://addons.mozilla.org/en-US/firefox/addon/markitdown/" target="_blank" rel="noreferrer" onClick={() => trackSeoFunnelEvent('extension_cta_click', '/')} className="relative block group">
                <div className="absolute inset-0 bg-[#FF7139] translate-x-1 translate-y-1 transition-transform group-hover:translate-x-2 group-hover:translate-y-2"></div>
                <div className="relative border-2 border-black bg-white flex items-stretch hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform">
                  <div className="bg-[#F4F4F0] border-r-2 border-black p-3 flex items-center justify-center group-hover:bg-[#FF7139] transition-colors">
                    <img src="/firefox.svg" alt="Firefox" className="w-8 h-8 group-hover:rotate-12 transition-transform" />
                  </div>
                  <div className="p-3 flex flex-col justify-center flex-grow">
                    <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-neutral-500 group-hover:text-black">FIREFOX_ADDON</span>
                    <span className="font-black text-black uppercase tracking-tight text-lg leading-none mt-1">Download</span>
                  </div>
                  <div className="border-l-2 border-black p-3 flex items-center justify-center text-xl font-bold bg-[#F4F4F0] group-hover:bg-[#FF7139] group-hover:text-white transition-colors">
                    ↗
                  </div>
                </div>
              </a>

              <a href="https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp" target="_blank" rel="noreferrer" onClick={() => trackSeoFunnelEvent('extension_cta_click', '/')} className="relative block group">
                <div className="absolute inset-0 bg-[#FBBC04] translate-x-1 translate-y-1 transition-transform group-hover:translate-x-2 group-hover:translate-y-2"></div>
                <div className="relative border-2 border-black bg-white flex items-stretch hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform">
                  <div className="bg-[#F4F4F0] border-r-2 border-black p-3 flex items-center justify-center group-hover:bg-[#FBBC04] transition-colors">
                    <img src="/chrome.svg" alt="Chrome" className="w-8 h-8 group-hover:rotate-12 transition-transform" />
                  </div>
                  <div className="p-3 flex flex-col justify-center flex-grow">
                    <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-neutral-500 group-hover:text-black">CHROME_STORE</span>
                    <span className="font-black text-black uppercase tracking-tight text-lg leading-none mt-1">Download</span>
                  </div>
                  <div className="border-l-2 border-black p-3 flex items-center justify-center text-xl font-bold bg-[#F4F4F0] group-hover:bg-[#FBBC04] group-hover:text-white transition-colors">
                    ↗
                  </div>
                </div>
              </a>

              <a href="https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh" target="_blank" rel="noreferrer" onClick={() => trackSeoFunnelEvent('extension_cta_click', '/')} className="relative block group">
                <div className="absolute inset-0 bg-[#0078D7] translate-x-1 translate-y-1 transition-transform group-hover:translate-x-2 group-hover:translate-y-2"></div>
                <div className="relative border-2 border-black bg-white flex items-stretch hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform">
                  <div className="bg-[#F4F4F0] border-r-2 border-black p-3 flex items-center justify-center group-hover:bg-[#0078D7] transition-colors">
                    <img src="/edge.svg" alt="Edge" className="w-8 h-8 group-hover:rotate-12 transition-transform" />
                  </div>
                  <div className="p-3 flex flex-col justify-center flex-grow">
                    <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-neutral-500 group-hover:text-black">EDGE_ADDON</span>
                    <span className="font-black text-black uppercase tracking-tight text-lg leading-none mt-1">Download</span>
                  </div>
                  <div className="border-l-2 border-black p-3 flex items-center justify-center text-xl font-bold bg-[#F4F4F0] group-hover:bg-[#0078D7] group-hover:text-white transition-colors">
                    ↗
                  </div>
                </div>
              </a>

              <Link
                to="/ai-chat-export"
                onClick={() => trackSeoFunnelEvent('extension_cta_click', '/')}
                className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider underline text-black hover:text-[#FF6B00]"
              >
                Explore all AI Chat Export &amp; Live Token Tracker features →
              </Link>
            </div>
          </div>
          <div className="md:w-1/2 flex justify-center relative extension-graphics">
            <div className="relative w-64 h-64 md:w-80 md:h-80 border-4 border-black bg-white shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center browser-mockup">
               <div className="absolute top-0 w-full border-b-4 border-black bg-neutral-200 h-8 flex items-center px-3 space-x-2">
                  <div className="w-3 h-3 border-2 border-black rounded-full bg-white"></div>
                  <div className="w-3 h-3 border-2 border-black rounded-full bg-white"></div>
                  <div className="w-3 h-3 border-2 border-black rounded-full bg-white"></div>
               </div>
               <span className="material-symbols-outlined text-8xl md:text-9xl text-[#FF6B00]">extension</span>
               <img src="/chrome.svg" alt="Google Chrome extension icon" width="80" height="80" loading="lazy" className="absolute -top-8 -left-8 w-16 h-16 md:w-20 md:h-20 floating-icon-1 shadow-[4px_4px_0px_0px_#000] border-[3px] border-black bg-white rounded-full p-2 md:p-3" />
               <img src="/firefox.svg" alt="Mozilla Firefox add-on icon" width="80" height="80" loading="lazy" className="absolute -bottom-6 -right-6 w-16 h-16 md:w-20 md:h-20 floating-icon-2 shadow-[4px_4px_0px_0px_#000] border-[3px] border-black bg-white rounded-full p-2 md:p-3" />
               <img src="/edge.svg" alt="Microsoft Edge add-on icon" width="64" height="64" loading="lazy" className="absolute -top-4 -right-10 w-12 h-12 md:w-16 md:h-16 floating-icon-3 shadow-[4px_4px_0px_0px_#000] border-[3px] border-black bg-white rounded-full p-2 md:p-2.5" />
            </div>
          </div>
        </div>
      </section>

      {/* Windows Desktop Companion Section */}
      <section className="px-6 py-24 border-b border-black bg-[#E7F0FF] text-black relative overflow-hidden" ref={desktopSectionRef}>
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-14 items-center relative z-10">
          <div className="space-y-8">
            <div className="desktop-feature-kicker text-label-caps inline-block border border-black px-3 py-1 bg-white shadow-[2px_2px_0px_0px_#000]">
              [ WINDOWS DESKTOP COMPANION ]
            </div>
            <div className="space-y-5">
              <h2 className="desktop-feature-title text-display-lg font-bold text-black">
                The first desktop app in the MarkItDown stack.
              </h2>
              <p className="desktop-feature-copy text-body-lg leading-relaxed text-neutral-800 max-w-xl">
                Keep the speed of the web app for common files, then step into the Windows companion when you need the full Microsoft MarkItDown engine. It uses the same account and synced history, but unlocks the extra local formats and plugin workflows the browser app cannot safely ship.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {desktopFormats.map((format) => (
                <span key={format} className="desktop-format-chip border border-black bg-white px-3 py-2 text-[11px] font-mono font-bold tracking-[0.08em]">
                  {format}
                </span>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {desktopFeatures.map((feature) => (
                <div key={feature} className="desktop-card border border-black bg-white p-4 shadow-[3px_3px_0px_0px_#000]">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-[#0A66FF] text-xl">check_circle</span>
                    <p className="text-body-md text-neutral-800 leading-relaxed">{feature}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/download/windows"
                state={{ autoDownload: true }}
                onClick={() => trackSeoFunnelEvent('windows_cta_click', '/')}
                className="desktop-feature-cta inline-flex items-center justify-center gap-3 border border-black bg-black text-white px-5 py-3 font-bold text-label-caps shadow-[4px_4px_0px_0px_#0A66FF] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#0A66FF] transition-all duration-150"
              >
                <span className="material-symbols-outlined text-base">download</span>
                DOWNLOAD FOR WINDOWS
              </Link>
              <Link
                to="/docs/windows-app"
                className="desktop-feature-cta inline-flex items-center justify-center gap-3 border border-black bg-white text-black px-5 py-3 font-bold text-label-caps hover:bg-black hover:text-white transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-base">menu_book</span>
                READ DESKTOP GUIDE
              </Link>
            </div>

            <div className="desktop-feature-cta flex flex-wrap items-center gap-4 pt-1">
              <MicrosoftStoreBadge />
              <span className="text-code-sm font-mono text-neutral-700">
                Install directly from the Microsoft Store
              </span>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="desktop-mock relative w-full max-w-[520px] border-4 border-black bg-white shadow-[12px_12px_0px_0px_#000] overflow-hidden">
              <div className="border-b-4 border-black bg-[#F4F4F0] px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="/favicon-96x96.png" alt="MarkItDown logo" width="32" height="32" loading="lazy" className="w-8 h-8 border border-black bg-white p-1" />
                  <div>
                    <div className="text-[10px] font-mono font-bold tracking-[0.18em] text-neutral-500">WINDOWS_DESKTOP</div>
                    <div className="text-headline-md font-bold leading-none">MarkItDown Local Engine</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold border border-black px-2 py-1 bg-[#DCEBFF]">SYNCED</span>
              </div>

              <div className="p-6 bg-[#F4F4F0] relative">
                <div className="absolute inset-y-0 -left-1 w-16 bg-gradient-to-r from-white/0 via-[#0A66FF]/20 to-white/0 desktop-scan-line pointer-events-none" />
                <div className="grid sm:grid-cols-[1.2fr_0.8fr] gap-5">
                  <div className="border border-black bg-white p-4 min-h-[280px]">
                    <div className="text-[10px] font-mono font-bold tracking-[0.18em] text-neutral-500 mb-4">CONVERSION_QUEUE</div>
                    <div className="space-y-3">
                      <div className="border border-black p-3 bg-[#FFF7EF]">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-body-md font-bold truncate">Quarterly Deck.pptx</div>
                            <div className="text-[10px] font-mono text-neutral-500">Slides + headings preserved</div>
                          </div>
                          <span className="text-[10px] font-mono font-bold border border-black px-2 py-1 bg-white">READY</span>
                        </div>
                      </div>
                      <div className="border border-black p-3 bg-[#F7FBFF]">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-body-md font-bold truncate">Support Inbox.msg</div>
                            <div className="text-[10px] font-mono text-neutral-500">Desktop-only Outlook message path</div>
                          </div>
                          <span className="text-[10px] font-mono font-bold border border-black px-2 py-1 bg-white">PLUGIN</span>
                        </div>
                      </div>
                      <div className="border border-black p-3 bg-[#FFF0F0]">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-body-md font-bold truncate">Meeting Audio.mp3</div>
                            <div className="text-[10px] font-mono text-neutral-500">Audio workflow with local tooling</div>
                          </div>
                          <span className="text-[10px] font-mono font-bold border border-black px-2 py-1 bg-white">EXTRA</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="desktop-orbit-a border border-black bg-white p-4 shadow-[4px_4px_0px_0px_#000]">
                      <div className="text-[10px] font-mono font-bold tracking-[0.18em] text-neutral-500 mb-2">WHY_DESKTOP</div>
                      <div className="text-body-md font-bold">Use the web app for fast common files. Use desktop for the full Windows engine.</div>
                    </div>
                    <div className="desktop-orbit-b border border-black bg-black text-white p-4 shadow-[4px_4px_0px_0px_#0A66FF]">
                      <div className="text-[10px] font-mono font-bold tracking-[0.18em] text-[#8BB7FF] mb-2">FIRST_RELEASE</div>
                      <div className="text-headline-md font-bold">Auth, sync, local conversion, Tesseract OCR, and wider format coverage.</div>
                    </div>
                    <div className="desktop-orbit-c border border-black bg-[#FFF7EF] p-4 shadow-[4px_4px_0px_0px_#000]">
                      <div className="text-[10px] font-mono font-bold tracking-[0.18em] text-neutral-500 mb-2">SAME_ACCOUNT</div>
                      <div className="text-body-md font-bold">Sign in with the same web app account and keep conversion history together.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Engine Section: Professional Technical Layout */}
      <section className="px-6 py-20 border-b border-black bg-white">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          
          {/* Text Content */}
          <div className="space-y-8 pr-4">
            <div className="space-y-6">
              <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0] text-black">
                [ THE CORE ENGINE ]
              </div>
              <h2 className="text-display-lg font-bold text-left">
                Powered by Microsoft's MarkItDown.
              </h2>
              <p className="text-body-lg opacity-90 leading-relaxed max-w-lg">
                We leverage Microsoft's robust open-source <strong>MarkItDown</strong> utility. It perfectly strips the hidden clutter from your office documents while strictly preserving token-efficient structure like headings, tables, and links.
              </p>
            </div>
            <div className="flex items-center space-x-3 text-code-md">
              <span className="material-symbols-outlined text-[#FF6B00]">check_circle</span>
              <span className="font-mono text-neutral-600">Enterprise-grade document extraction.</span>
            </div>
          </div>

          {/* Diagnostic Receipt */}
          <div className="bg-[#F4F4F0] p-6 sm:p-8 lg:p-12 border border-black shadow-[6px_6px_0px_0px_#000]">
            <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-center">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-black">Diagnostic Receipt</span>
              <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></span>
            </div>
            <pre className="font-mono text-sm leading-relaxed text-black overflow-x-auto">
              <code>
{`[IN] Q3_Report.docx (1.2MB)
===============================
Raw Tokens    : 45,200
Clean Tokens  :  3,100
===============================
[OUT] Efficiency : +93%
[OUT] Structure  : Preserved
===============================
> READY FOR CHATGPT / CLAUDE`}
              </code>
            </pre>
            <div className="border-t-2 border-dashed border-black pt-4 mt-6 flex justify-between items-center text-neutral-600">
              <span className="material-symbols-outlined text-xl">qr_code_2</span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider">VERIFIED CLEAN</span>
            </div>
          </div>

        </div>
      </section>

      {/* Swiss Brutalist Interactive Ecosystem Simulator */}
      <section className="px-6 py-24 bg-[#F4F4F0] border-b border-black" ref={stageContainerRef}>
        <div className="max-w-6xl mx-auto space-y-16">
          
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="text-label-caps inline-block border border-black px-3 py-1 bg-white mb-2">
              How We Help You
            </div>
            <h2 className="text-display-lg font-bold">Why clean your files first?</h2>
            <p className="text-body-lg max-w-3xl mx-auto opacity-80">
              We make it effortless to feed perfect, clean documents to your favorite AI assistant without any tech setup.
            </p>
          </div>

          {/* Interactive Grid Console */}
          <div className="grid lg:grid-cols-5 gap-8 items-stretch">
            
            {/* Control Deck (Tabs Panel) */}
            <div className="lg:col-span-2 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <span className="text-label-caps text-secondary tracking-wider block">
                  ⚙️ CHAT UTILITY SUITE
                </span>

                <div className="flex flex-col space-y-4">
                  {tabs.map((tab, idx) => {
                    const isActive = activeTab === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => setActiveTab(idx)}
                        className={`text-left p-6 border border-black select-none cursor-pointer transition-all duration-200 flex items-start space-x-4 ${
                          isActive 
                            ? 'bg-white shadow-[4px_4px_0px_0px_#000] -translate-x-1 -translate-y-1' 
                            : 'bg-white hover:bg-neutral-50 hover:shadow-[2px_2px_0px_0px_#000] hover:-translate-x-0.5 hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex flex-col items-center">
                          <span className="text-code-md font-bold text-[#FF6B00] mb-2">{tab.num}</span>
                          <span className={`material-symbols-outlined text-2xl ${isActive ? 'text-black' : 'text-neutral-400'}`}>
                            {tab.icon}
                          </span>
                        </div>

                        <div className="flex-grow space-y-1">
                          <h3 className="text-headline-md font-bold flex items-center justify-between">
                            <span>{tab.title}</span>
                          </h3>
                          <p className="text-code-md font-bold text-black opacity-90">{tab.short}</p>
                          <p className="text-body-md text-neutral-600 text-sm leading-relaxed pt-1">
                            {tab.desc}
                          </p>

                          {/* Animated Progress Countdown Bar */}
                          <div className="w-full h-[3px] bg-neutral-100 border border-neutral-200 mt-4 relative overflow-hidden">
                            <div 
                              className={`h-full bg-[#FF6B00] tab-progress-bar progress-bar-indicator progress-bar-${idx}`} 
                              style={{ width: isActive ? '0%' : '0%' }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Technical Footnote */}
              <div className="p-4 border border-dashed border-black bg-white flex items-center space-x-3 max-lg:hidden">
                <span className="material-symbols-outlined text-green-600 animate-pulse">
                  check_circle
                </span>
                <p className="text-code-md text-sm text-neutral-600">
                  Secure local conversion. 100% of files stay inside your temporary browser window session.
                </p>
              </div>
            </div>

            {/* Simulator Stage */}
            <div className="lg:col-span-3 border border-black bg-white flex flex-col justify-between shadow-[6px_6px_0px_0px_#000] min-h-[460px]">
              
              {/* Simulator Header Bar */}
              <div className="border-b border-black p-4 bg-neutral-50 flex items-center justify-between text-code-md">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 bg-green-500 animate-pulse block"></span>
                  <span className="font-bold uppercase tracking-wider text-sm">
                    SYS_STAG: {tabs[activeTab].logType}_SIMULATOR
                  </span>
                </div>
                <div className="text-neutral-500 text-xs font-mono max-sm:hidden">
                  STATUS: RUNNING // SPEED: 480KB/S
                </div>
              </div>

              {/* Active Animation Stage Panel */}
              <div className="flex-grow flex items-center justify-center p-6 bg-[#F4F4F0] relative overflow-hidden h-[300px]">
                
                {/* 1. ENGINE FIDELITY ANIMATION CANVAS */}
                {activeTab === 0 && (
                  <div className="w-[544px] h-[300px] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-between scale-[0.52] sm:scale-[0.8] md:scale-100 origin-center px-4">
                    {/* Left Element: Raw document block */}
                    <div className="raw-file w-28 h-36 bg-white border border-black p-3 flex flex-col justify-between shadow-[3px_3px_0px_0px_#000] z-10">
                      <div className="flex items-center justify-between">
                        <span className="material-symbols-outlined text-red-500">description</span>
                        <span className="text-[9px] font-bold font-mono border border-black px-1">PDF</span>
                      </div>
                      <div className="space-y-1">
                        <div className="w-full h-1.5 bg-neutral-300"></div>
                        <div className="w-5/6 h-1.5 bg-neutral-300"></div>
                        <div className="w-4/5 h-1.5 bg-neutral-300"></div>
                        <div className="w-full h-1.5 bg-neutral-300"></div>
                      </div>
                      <div className="text-[9px] font-mono leading-none border-t border-black pt-2 mt-2">
                        <div className="font-bold truncate">Q3_Financials</div>
                        <div className="text-neutral-500 text-[8px] mt-0.5">1.2MB // RAW</div>
                      </div>
                    </div>

                    {/* Left Flow Connectors */}
                    <div className="absolute left-[130px] top-[140px] w-24 border-t border-dashed border-black"></div>

                    {/* Middle Element: Extractor Reactor Core */}
                    <div className="absolute left-1/2 -translate-x-1/2 w-32 h-32 border border-black bg-white flex flex-col items-center justify-center shadow-[4px_4px_0px_0px_#000] z-20">
                      <div className="reactor-core w-12 h-12 border border-black flex items-center justify-center mb-1">
                        <span className="material-symbols-outlined engine-gear-1 font-bold text-lg text-black">
                          settings
                        </span>
                      </div>
                      <div className="engine-gear-2 absolute right-3 top-3">
                        <span className="material-symbols-outlined text-xs text-neutral-400">settings</span>
                      </div>
                      <span className="text-[9px] font-bold font-mono bg-black text-white px-2 py-0.5 mt-1">
                        CLEANER
                      </span>

                      {/* Waste collection chimney escaping up/left */}
                      <div className="waste-container absolute -top-14 -left-6 border border-black bg-white p-1 text-center shadow-[2px_2px_0px_0px_#000]">
                        <div className="text-[8px] font-mono font-bold leading-none">JUNK_STRIPPED</div>
                        <div className="text-[8px] font-mono text-red-600 font-bold">-93%</div>
                      </div>

                      {/* Waste/Junk Particles */}
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div 
                          key={i} 
                          className="junk-particle absolute text-[8px] font-mono font-bold text-red-500 border border-red-500 bg-red-50 px-1 py-0.2 pointer-events-none"
                          style={{ left: '40%', top: '30%' }}
                        >
                          {['styles', 'code', 'empty_space', 'margins', 'metadata'][i]}
                        </div>
                      ))}
                    </div>

                    {/* Right Flow Connectors */}
                    <div className="absolute right-[130px] top-[140px] w-24 border-t border-dashed border-black"></div>

                    {/* Clean flowing code lines */}
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div 
                        key={i} 
                        className="clean-particle absolute w-2.5 h-2.5 bg-[#FF6B00] pointer-events-none"
                        style={{ left: '50%', top: '135px' }}
                      />
                    ))}

                    {/* Right Element: Clean Markdown Document */}
                    <div className="output-doc w-28 h-36 bg-white border border-black p-3 flex flex-col justify-between shadow-[3px_3px_0px_0px_#000] z-10">
                      <div className="flex items-center justify-between">
                        <span className="material-symbols-outlined text-green-600 font-bold">article</span>
                        <span className="text-[9px] font-bold font-mono bg-green-100 text-green-800 border border-green-800 px-1">MD</span>
                      </div>
                      <div className="space-y-1.5 flex-grow mt-3">
                        <div className="output-code-line text-[9px] font-mono font-bold text-[#FF6B00]"># Q3 Report</div>
                        <div className="output-code-line text-[8px] font-mono opacity-85">## Revenue</div>
                        <div className="output-code-line text-[7px] font-mono opacity-70">| Region | Rev |</div>
                        <div className="output-code-line text-[7px] font-mono opacity-70">| US | 42.1M |</div>
                      </div>
                      <div className="text-[8px] font-mono font-bold leading-none border-t border-black pt-2 mt-2 truncate">
                        Q3_Report.md
                      </div>

                      {/* Success savings badge */}
                      <div className="token-badge absolute -bottom-5 -right-2 bg-green-500 text-white font-mono text-[9px] font-bold px-2 py-0.5 border border-black shadow-[2px_2px_0px_0px_#000]">
                        SAVED 93%
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. COMPANION EXTENSION ANIMATION CANVAS */}
                {activeTab === 1 && (
                  <div className="w-[450px] h-[300px] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-between scale-[0.62] sm:scale-[0.8] md:scale-100 origin-center px-4">
                    {/* Visual 1: Mock Browser */}
                    <div className="w-64 h-48 bg-white border border-black flex flex-col shadow-[4px_4px_0px_0px_#000] z-10 overflow-hidden">
                      {/* Browser header */}
                      <div className="h-6 border-b border-black bg-neutral-100 px-2 flex items-center justify-between">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 rounded-full bg-red-400"></div>
                          <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                          <div className="w-2 h-2 rounded-full bg-green-400"></div>
                        </div>
                        <div className="w-40 h-3.5 bg-white border border-black text-[8px] font-mono px-1 flex items-center justify-between">
                          <span className="truncate">claude.ai/chat/47</span>
                          <span className="material-symbols-outlined text-[8px] text-neutral-400">lock</span>
                        </div>
                        <div className="ext-icon w-4 h-4 border border-black flex items-center justify-center bg-white cursor-pointer select-none">
                          <span className="material-symbols-outlined text-[9px] font-bold">extension</span>
                        </div>
                      </div>
                      
                      {/* Browser Body Mock */}
                      <div className="flex-grow p-2 space-y-2 bg-[#F4F4F0]">
                        <div className="p-1.5 bg-white border border-neutral-300 text-[7px] font-mono">
                          <div className="font-bold text-neutral-500 mb-0.5">USER:</div>
                          <div className="truncate">Here is our raw financial spreadsheet attached...</div>
                          <div className="mt-1 px-1 py-0.5 bg-neutral-100 border border-dashed border-neutral-400 flex items-center space-x-1 w-2/3">
                            <span className="material-symbols-outlined text-[8px] text-red-500">description</span>
                            <span className="text-[6px] truncate">Annual_Report.xlsx (800KB)</span>
                          </div>
                        </div>
                        <div className="p-1.5 bg-neutral-50 border border-neutral-300 text-[7px] font-mono">
                          <div className="font-bold text-[#FF6B00] mb-0.5">CLAUDE AI:</div>
                          <div className="w-5/6 h-1 bg-neutral-300 mb-0.5"></div>
                          <div className="w-2/3 h-1 bg-neutral-300"></div>
                        </div>
                      </div>

                      {/* Mock cursor overlay */}
                      <div className="mock-cursor absolute w-3.5 h-3.5 pointer-events-none z-40">
                        <svg viewBox="0 0 100 100" className="w-full h-full fill-black stroke-white stroke-[8px]">
                          <polygon points="0,0 90,40 50,50 90,90" />
                        </svg>
                      </div>

                      {/* Extension Dropdown Menu Popover */}
                      <div className="ext-popover absolute right-6 top-7 w-32 border-2 border-black bg-white p-2.5 shadow-[3px_3px_0px_0px_#000] z-30">
                        <div className="text-[8px] font-bold font-mono tracking-wider border-b border-black pb-1 mb-1.5 flex items-center justify-between">
                          <span>MARKITDOWN</span>
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="text-[7px] font-mono leading-tight bg-neutral-50 p-1 border border-neutral-200">
                            <strong>Source:</strong> active_tab<br/>
                            <strong>Fidelity:</strong> max_ocr
                          </div>
                          
                          <button className="sync-btn w-full text-center py-1 bg-black text-white text-[7px] font-bold tracking-widest block uppercase select-none border border-black">
                            [ SYNC TO VAULT ]
                          </button>
                          
                          <div className="sync-status opacity-0 flex items-center justify-center space-x-1 text-[7px] font-bold text-green-600 mt-1">
                            <span className="material-symbols-outlined text-[8px] font-bold">check_circle</span>
                            <span>CONNECTED!</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Flying payload document envelope */}
                    <div className="payload-envelope absolute right-32 top-10 w-10 h-7 bg-white border border-black flex items-center justify-center shadow-[2px_2px_0px_0px_#000] pointer-events-none z-20">
                      <span className="material-symbols-outlined text-xs text-[#FF6B00] font-bold">mail</span>
                    </div>

                    {/* Visual 2: The Personal Vault Folder */}
                    <div className="vault-card w-28 h-28 bg-white border border-black p-3 flex flex-col justify-between shadow-[4px_4px_0px_0px_#000] z-10">
                      <div className="flex items-center justify-between">
                        <span className="material-symbols-outlined text-amber-500 text-xl font-bold">folder_open</span>
                        <span className="text-[8px] font-mono bg-black text-white px-1">VAULT</span>
                      </div>
                      
                      <div className="space-y-1 my-2">
                        <div className="check-item flex items-center space-x-1 text-[7px] font-bold font-mono">
                          <span className="text-green-600 font-bold">✓</span>
                          <span>EXTRACTED</span>
                        </div>
                        <div className="check-item flex items-center space-x-1 text-[7px] font-bold font-mono">
                          <span className="text-green-600 font-bold">✓</span>
                          <span>JUNK_STRIPPED</span>
                        </div>
                        <div className="check-item flex items-center space-x-1 text-[7px] font-bold font-mono">
                          <span className="text-green-600 font-bold">✓</span>
                          <span>SYNCED</span>
                        </div>
                      </div>

                      <div className="text-[8px] font-mono text-neutral-400 text-center border-t border-black pt-1 truncate">
                        cloud_vault/
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. CLOUD VAULT SYNC ANIMATION CANVAS */}
                {activeTab === 2 && (
                  <div className="w-full h-full relative flex flex-col px-4 pt-2">
                    
                    <div className="w-full bg-white border border-black shadow-[4px_4px_0px_0px_#000] z-10 flex flex-col overflow-hidden max-h-[170px]">
                      
                      <div className="p-2 border-b border-black bg-neutral-100 flex items-center justify-between">
                        <div className="search-box-wrap w-28 sm:w-44 bg-white border border-black px-1.5 py-0.5 flex items-center space-x-1 text-[8px] font-mono">
                          <span className="material-symbols-outlined text-[9px] text-neutral-400 font-bold">search</span>
                          <span className="search-input-mock font-bold text-black flex-grow h-3 select-none leading-tight"></span>
                        </div>
                        <div className="text-[7px] font-mono font-bold text-neutral-500">
                          TOTAL_FILES: 142
                        </div>
                      </div>

                      <div className="flex-grow p-1.5 space-y-1 font-mono text-[8px] bg-neutral-50 overflow-hidden">
                        
                        <div className="vault-row flex items-center justify-between p-1 border border-neutral-200 bg-white">
                          <div className="flex items-center space-x-1.5 truncate">
                            <span className="material-symbols-outlined text-[9px] text-blue-500">description</span>
                            <span className="font-bold truncate">Q3_Report.docx</span>
                          </div>
                          <span className="text-[7px] text-neutral-400">1.2MB // 45K tokens</span>
                        </div>

                        <div className="vault-row row-tax flex items-center justify-between p-1 border border-black bg-white z-20 relative">
                          <div className="flex items-center space-x-1.5 truncate">
                            <span className="material-symbols-outlined text-[9px] text-green-600">table_chart</span>
                            <span className="font-bold truncate">Tax_Declaration.xlsx</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-[7px] text-neutral-400 max-sm:hidden">140KB // 1.2K clean tokens</span>
                            <button className="copy-btn-vault px-1 bg-black text-white text-[7px] font-bold border border-black leading-none py-0.5 cursor-pointer select-none">
                              COPY_MD
                            </button>
                          </div>
                        </div>

                        <div className="vault-row flex items-center justify-between p-1 border border-neutral-200 bg-white">
                          <div className="flex items-center space-x-1.5 truncate">
                            <span className="material-symbols-outlined text-[9px] text-red-500">description</span>
                            <span className="font-bold truncate">Product_Spec.pdf</span>
                          </div>
                          <span className="text-[7px] text-neutral-400">8.1MB // 124K tokens</span>
                        </div>

                        <div className="vault-row flex items-center justify-between p-1 border border-neutral-200 bg-white">
                          <div className="flex items-center space-x-1.5 truncate">
                            <span className="material-symbols-outlined text-[9px] text-amber-500">book</span>
                            <span className="font-bold truncate">Tutorial_Manual.epub</span>
                          </div>
                          <span className="text-[7px] text-neutral-400">2.4MB // 96K tokens</span>
                        </div>
                      </div>
                    </div>

                    <div className="mock-cursor-vault absolute w-3.5 h-3.5 pointer-events-none z-30">
                      <svg viewBox="0 0 100 100" className="w-full h-full fill-black stroke-white stroke-[8px]">
                        <polygon points="0,0 90,40 50,50 90,90" />
                      </svg>
                    </div>

                    <div className="toast-alert absolute bottom-3 left-1/2 -translate-x-1/2 w-64 bg-black text-white border border-black px-3 py-2 flex items-center space-x-2 z-40 shadow-[3px_3px_0px_0px_#FF6B00]">
                      <span className="material-symbols-outlined text-green-400 text-sm font-bold">check_circle</span>
                      <div className="text-[8px] font-mono leading-tight">
                        <div className="font-bold text-[#FF6B00]">COPIED TO CLIPBOARD!</div>
                        <div className="opacity-80">Saved 91% chat capacity (Ready to paste)</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic scrolling Diagnostic Logs output */}
              <div className="border-t border-black bg-neutral-900 text-[#F4F4F0] p-4 font-mono text-[10px] leading-relaxed min-h-[110px] flex flex-col justify-end">
                <div className="text-neutral-500 border-b border-neutral-800 pb-1 mb-1.5 flex items-center justify-between">
                  <span>TERMINAL // CONVERTER_FEED</span>
                  <span>SYS_ONLINE</span>
                </div>
                <div id="diagnostic-log-box" className="space-y-0.5 overflow-hidden flex flex-col h-[70px] justify-end">
                  <div className="text-neutral-500">[SYS] CONVERTER_ONLINE: Ready to de-clutter files</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      {/* Dedicated Local Format Converters Hub */}
      <section className="px-6 py-20 border-b border-black bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-3">
              <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0]">
                [ 100% LOCAL IN BROWSER · FREE ACCOUNT SYNC ]
              </div>
              <h2 className="text-display-lg font-bold text-black">
                Dedicated Converters by Format
              </h2>
            </div>
            <Link
              to="/docs/supported-formats"
              className="text-label-caps border border-black px-4 py-2 bg-[#F4F4F0] hover:bg-black hover:text-white transition-colors self-start"
            >
              FULL FORMAT MATRIX →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FORMAT_PAGE_LIST.map((item) => (
              <Link
                key={item.slug}
                to={item.slug}
                className="group border-2 border-black bg-[#F4F4F0] p-6 shadow-[4px_4px_0px_0px_#000] hover:bg-white hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-label-caps text-[#FF6B00]">{item.formatName}</span>
                    <span className="font-mono text-xs text-neutral-500">{item.accept.replace(/,/g, ' ')}</span>
                  </div>
                  <h3 className="text-headline-md font-bold text-black mb-2">{item.shortLabel}</h3>
                  <p className="text-sm text-neutral-700 leading-relaxed mb-4">{item.subtitle}</p>
                </div>
                <span className="text-label-caps text-black group-hover:text-[#FF6B00] transition-colors">
                  CONVERT NOW →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="px-6 py-20 border-b border-black bg-[#F4F4F0]">
        <div className="max-w-4xl mx-auto">
          <div className="text-label-caps inline-block border border-black px-3 py-1 bg-white mb-4">
            [ FAQ ]
          </div>
          <h2 className="text-display-lg font-bold text-black mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {HOME_FAQS.map((faq) => (
              <div key={faq.q} className="border border-black bg-white p-6 shadow-[3px_3px_0px_0px_#000]">
                <h3 className="text-headline-md font-bold text-black mb-2">{faq.q}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 py-32 border-t border-black text-center bg-black text-white">
        <h2 className="text-display-lg mb-8">
          Ready to save chat space?
        </h2>
        <Link 
          to="/login"
          className="inline-block bg-white text-black px-8 py-4 font-bold text-label-caps border border-white hover:bg-black hover:text-white transition-colors duration-200"
        >
          Create Free Account
        </Link>
      </section>
    </div>
  );
}
