Application error: ReferenceError: D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\add_api.ejs:125
    123|         </main>
    124| 
 >> 125|         <%- include('./partials/modal_confirm_action.ejs', {
    126|             formId: 'formAddApi',
    127|             modalId: 'modalConfirmAddApi',
    128|             modalTitle: 'Confirm New API Name',

D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\views\partials\modal_confirm_action.ejs:70
    68| 
    69|             const submitButton = document.getElementById(
 >> 70|                 "<%= submitButtonId || '' %>"
    71|             );
    72| 
    73|             if (!form || !modal.length || !confirmButton) {

submitButtonId is not defined
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:45:26)
    at modal_confirm_action (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at include (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:640:47)
    at eval (eval at compile (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:613:18), <anonymous>:36:17)
    at add_api (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:649:23)
    at tryHandleCache (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:247:42)
    at ejs.renderFile [as engine] (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\ejs\lib\cjs\ejs.js:422:12)
    at View.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\view.js:139:8)
    at tryRender (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:627:10)
    at app.render (D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\express\lib\application.js:574:3) {
  path: 'D:\\17. Belajar Programming\\Latihan Programming\\Project Bulk Upload FIle\\views\\add_api.ejs'
}
