/** @type {import('tailwindcss').Config} */
module.exports = {
 content: ['./dist/index.html','./dist/assets/main.js'],
 theme: {extend:{
  colors: {ink:'#0c2044', accent:'#155cf4', copy:'#445777', frost:'#eef6ff'},
  fontFamily:{sans:['"DM Sans"', 'Arial','sans-serif'],display:['Manrope','"DM Sans"','sans-serif']}
 }},
 plugins: []
};
