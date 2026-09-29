/**
 * Translates common Pydantic validation errors and API errors to Persian
 */
export function translateErrorMessage(err: any): string {
  let detail = err?.response?.data?.detail || '';
  
  // Translate common Pydantic validation errors to Persian
  const pydanticTranslations: Record<string, string> = {
    'String should have at least 8 characters': 'رمز عبور باید حداقل 8 کاراکتر باشد',
    'String should have at most 128 characters': 'رمز عبور نباید بیشتر از 128 کاراکتر باشد',
    'String should have at least 6 characters': 'کد تایید باید 6 رقم باشد',
    'String should have at most 6 characters': 'کد تایید باید 6 رقم باشد',
    'String should have at least 11 characters': 'شماره موبایل باید 11 رقم باشد',
    'String should have at most 11 characters': 'شماره موبایل باید 11 رقم باشد',
    'Field required': 'این فیلد الزامی است',
    'Input should be a valid string': 'مقدار وارد شده باید متن باشد',
    'String should match pattern': 'فرمت وارد شده صحیح نیست',
    'value is not a valid phone number': 'شماره موبایل نامعتبر است',
    'Input should be a valid integer': 'مقدار وارد شده باید عدد صحیح باشد',
    'Input should be a valid boolean': 'مقدار وارد شده باید true یا false باشد',
  };
  
  // Convert detail to string if it's an object (Pydantic validation error)
  if (typeof detail === 'object') {
    if (Array.isArray(detail)) {
      detail = detail.map(e => e.msg || JSON.stringify(e)).join(', ');
    } else {
      detail = detail.msg || JSON.stringify(detail);
    }
  }
  
  detail = String(detail);
  
  // Apply translations
  for (const [english, persian] of Object.entries(pydanticTranslations)) {
    if (detail.includes(english)) {
      detail = detail.replace(english, persian);
    }
  }
  
  return detail;
}
