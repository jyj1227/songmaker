// DOM 요소들
const apiKeyInput = document.getElementById('apiKey');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const topicInput = document.getElementById('topic');
const styleSelect = document.getElementById('style');
const generateBtn = document.getElementById('generateLyrics');
const resultSection = document.getElementById('resultSection');
const songTitle = document.getElementById('songTitle');
const songStyle = document.getElementById('songStyle');
const lyricsText = document.getElementById('lyricsText');
const sunoFormat = document.getElementById('sunoFormat');
const copyLyricsBtn = document.getElementById('copyLyrics');
const copySunoBtn = document.getElementById('copySuno');
const newGenerationBtn = document.getElementById('newGeneration');
const toast = document.getElementById('toast');

// 로컬스토리지 키
const API_KEY_STORAGE = 'musicbank_api_key';

// 페이지 로드 시 저장된 API 키 불러오기
document.addEventListener('DOMContentLoaded', function() {
    loadSavedApiKey();
});

// 저장된 API 키 불러오기
function loadSavedApiKey() {
    const savedApiKey = localStorage.getItem(API_KEY_STORAGE);
    if (savedApiKey) {
        apiKeyInput.value = savedApiKey;
    }
}

// API 키 저장
saveApiKeyBtn.addEventListener('click', function() {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        showToast('API 키를 입력해주세요.');
        return;
    }
    
    localStorage.setItem(API_KEY_STORAGE, apiKey);
    showToast('API 키가 저장되었습니다!');
});

// 가사 생성 버튼 클릭 이벤트
generateBtn.addEventListener('click', async function() {
    const apiKey = apiKeyInput.value.trim();
    const topic = topicInput.value.trim();
    const style = styleSelect.value;
    
    // 유효성 검사
    if (!apiKey) {
        showToast('API 키를 입력해주세요.');
        return;
    }
    
    if (!topic) {
        showToast('주제나 내용을 입력해주세요.');
        return;
    }
    
    // 로딩 상태 표시
    setLoadingState(true);
    
    try {
        const result = await generateLyrics(apiKey, topic, style);
        displayResult(result);
        showToast('가사가 성공적으로 생성되었습니다!');
    } catch (error) {
        console.error('가사 생성 오류:', error);
        showToast('가사 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        setLoadingState(false);
    }
});

// 로딩 상태 설정
function setLoadingState(isLoading) {
    const btnText = generateBtn.querySelector('.btn-text');
    const loading = generateBtn.querySelector('.loading');
    
    if (isLoading) {
        btnText.style.display = 'none';
        loading.style.display = 'inline-block';
        generateBtn.disabled = true;
    } else {
        btnText.style.display = 'inline-block';
        loading.style.display = 'none';
        generateBtn.disabled = false;
    }
}

// Gemini API를 사용한 가사 생성
async function generateLyrics(apiKey, topic, style) {
    const model = 'gemini-2.5-flash-preview-05-20';
    
    // 프롬프트 구성
    let prompt = `다음 주제로 노래 가사를 작성해주세요:

주제: ${topic}

요구사항:
1. 감정적이고 감동적인 가사를 작성해주세요
2. SUNO AI에서 사용할 수 있도록 적절한 구조로 작성해주세요
3. 각 구절은 4-8줄 정도로 구성해주세요
4. 후렴구(Chorus)를 포함해주세요
5. 노래의 스타일과 분위기도 추천해주세요

${style ? `추가로 ${style} 스타일로 작성해주세요.` : ''}

출력 형식:
제목: [노래 제목]
스타일: [음악 스타일]
가사:
[Verse 1]
[가사 내용]

[Chorus]
[후렴구]

[Verse 2]
[가사 내용]

[Chorus]
[후렴구]

[Bridge] (선택사항)
[브릿지 내용]

[Chorus]
[후렴구]

SUNO 양식:
[Verse 1]
[가사 내용]

[Chorus]
[후렴구]

[Verse 2]
[가사 내용]

[Chorus]
[후렴구]

[Bridge]
[브릿지 내용]

[Chorus]
[후렴구]`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.8,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048,
            }
        })
    });

    if (!response.ok) {
        throw new Error(`API 요청 실패: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('API 응답 형식이 올바르지 않습니다.');
    }

    return data.candidates[0].content.parts[0].text;
}

// 결과 표시
function displayResult(result) {
    // 결과 파싱
    const parsed = parseResult(result);
    
    // 결과 섹션 표시
    resultSection.style.display = 'block';
    resultSection.scrollIntoView({ behavior: 'smooth' });
    
    // 결과 내용 설정
    songTitle.textContent = parsed.title || '제목 없음';
    songStyle.textContent = parsed.style || '스타일 미지정';
    lyricsText.textContent = parsed.lyrics || result;
    sunoFormat.textContent = parsed.sunoFormat || parsed.lyrics || result;
}

// 결과 파싱 함수
function parseResult(result) {
    const lines = result.split('\n');
    let title = '';
    let style = '';
    let lyrics = '';
    let sunoFormat = '';
    
    let currentSection = '';
    let lyricsLines = [];
    let sunoLines = [];
    let inSunoSection = false;
    
    for (let line of lines) {
        const trimmedLine = line.trim();
        
        if (trimmedLine.startsWith('제목:')) {
            title = trimmedLine.replace('제목:', '').trim();
        } else if (trimmedLine.startsWith('스타일:')) {
            style = trimmedLine.replace('스타일:', '').trim();
        } else if (trimmedLine.startsWith('SUNO 양식:')) {
            inSunoSection = true;
            continue;
        } else if (trimmedLine.startsWith('가사:')) {
            inSunoSection = false;
            continue;
        }
        
        if (inSunoSection) {
            sunoLines.push(line);
        } else if (!trimmedLine.startsWith('제목:') && !trimmedLine.startsWith('스타일:') && !trimmedLine.startsWith('가사:')) {
            lyricsLines.push(line);
        }
    }
    
    lyrics = lyricsLines.join('\n');
    sunoFormat = sunoLines.join('\n');
    
    return {
        title,
        style,
        lyrics,
        sunoFormat: sunoFormat || lyrics
    };
}

// 복사 기능
copyLyricsBtn.addEventListener('click', function() {
    copyToClipboard(lyricsText.textContent);
    showToast('가사가 클립보드에 복사되었습니다!');
});

copySunoBtn.addEventListener('click', function() {
    copyToClipboard(sunoFormat.textContent);
    showToast('SUNO 양식이 클립보드에 복사되었습니다!');
});

// 클립보드에 복사
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (err) {
        // 폴백 방법
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
    }
}

// 새로 생성 버튼
newGenerationBtn.addEventListener('click', function() {
    resultSection.style.display = 'none';
    topicInput.value = '';
    styleSelect.value = '';
    topicInput.focus();
});

// 토스트 메시지 표시
function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Enter 키로 가사 생성
topicInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && e.ctrlKey) {
        generateBtn.click();
    }
});

// API 키 입력 시 Enter 키로 저장
apiKeyInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        saveApiKeyBtn.click();
    }
});

// 페이지 로드 시 첫 번째 입력 필드에 포커스
window.addEventListener('load', function() {
    if (!apiKeyInput.value) {
        apiKeyInput.focus();
    } else {
        topicInput.focus();
    }
});
