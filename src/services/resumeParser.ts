export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  text: string;
}

export class ResumeParser {
  static async parseFile(file: File): Promise<ParsedResume> {
    const fileType = file.name.split('.').pop()?.toLowerCase();
    
    if (fileType === 'pdf' || fileType === 'docx') {
      return this.parseTextFile(file);
    } else {
      throw new Error('Please upload PDF or DOCX file.');
    }
  }

  private static async parseTextFile(file: File): Promise<ParsedResume> {
    try {
      const text = await this.readFileAsText(file);
      return this.extractInfoFromText(text, file.name);
    } catch (error) {
      return {
        name: '',
        email: '',
        phone: '',
        text: 'File content extraction failed. Please enter information manually.',
      };
    }
  }

  private static async readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve(e.target?.result as string || '');
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  private static extractInfoFromText(text: string, filename: string): ParsedResume {
    const cleanedText = text.replace(/\s+/g, ' ').trim();
    
    return {
      name: this.extractName(cleanedText) || this.extractNameFromFilename(filename),
      email: this.extractEmail(cleanedText),
      phone: this.extractPhone(cleanedText),
      text: cleanedText.substring(0, 2000),
    };
  }

  private static extractName(text: string): string {
    const patterns = [
      /^([A-Z][a-z]+ [A-Z][a-z]+)/m,
      /(?:Name|Full Name)[:\-\s]*([A-Z][a-z]+ [A-Z][a-z]+)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
    return '';
  }

  private static extractEmail(text: string): string {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const match = text.match(emailRegex);
    return match ? match[0] : '';
  }

  private static extractPhone(text: string): string {
    const phonePatterns = [
      /\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{4}/,
      /\d{10}/,
    ];

    for (const pattern of phonePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }
    return '';
  }

  private static extractNameFromFilename(filename: string): string {
    const withoutExt = filename.split('.').slice(0, -1).join('.');
    const cleanName = withoutExt.replace(/(resume|cv)/gi, '').replace(/[_-]/g, ' ').trim();
    const words = cleanName.split(' ').filter(word => word.length > 1);
    
    if (words.length >= 2) {
      return words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }
    
    return '';
  }

  static validateParsedInfo(parsed: ParsedResume): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];
    if (!parsed.name) missingFields.push('name');
    if (!parsed.email) missingFields.push('email');
    if (!parsed.phone) missingFields.push('phone');
    
    return {
      isValid: missingFields.length === 0,
      missingFields
    };
  }
}