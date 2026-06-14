/** @type {import('tailwindcss').Config} */
module.exports = {
    // scanează toate paginile (inclusiv clasele din template-urile JS inline)
    content: ['./public/**/*.html', './public/js/**/*.js'],
    theme: {
        extend: {
            fontFamily: {
                bricolage: ['Bricolage Grotesque', 'sans-serif'],
                inter: ['Inter', 'sans-serif'],
            },
            colors: {
                // brand — lime accent (UVIO). used as a light bg accent, not body text
                primary: '#C5DC53',
                'primary-dark': '#B2C744',
                'primary-ink': '#55620f', // dark olive — readable accent text on light bg
                'primary-soft': '#eef3cf', // tint surface

                // neutrals (warm, UVIO cream family)
                cream: '#FCFFEB', // marketing page bg
                app: '#FAFBF3', // app page bg (slightly cooler cream)
                ink: '#1F1F1F', // headings / dark surfaces
                'dark-gray': '#494949', // body text
                'mid-gray': '#7c7f74', // secondary text
                muddywhite: '#F4F2EF',
                line: '#E7E8DC', // warm hairline border
                'line-strong': '#d6d8c7',

                // semantic status (Fancy Models) — strong fg + soft tint bg
                success: '#166534',
                'success-soft': '#dcfce7',
                warning: '#92400e',
                'warning-soft': '#fef3c7',
                danger: '#991b1b',
                'danger-soft': '#fee2e2',
                info: '#1e5f8a',
                'info-soft': '#dbeafe',
            },
        },
    },
    plugins: [],
};
