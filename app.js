const {createApp} = Vue

// create the Vue app
const afterSchool = createApp({
    
    data(){
        return{
            sitename: "After School Classes",

            // address of our Express server (change it to the Render link later)
            apiUrl: "http://localhost:3000",

            // all the lessons, filled by fetchLessons()
            lessons: []
        }
    },

    
    created(){
        this.fetchLessons();
    },

    // methods: the functions the page can use
    methods:{
        // GET /lessons: ask the server for every lesson
        async fetchLessons(){
            const url = this.apiUrl + "/lessons";
            let response = await fetch(url);
            this.lessons = await response.json();
        }
    }
})

// connect the Vue app to the div with id="app"
afterSchool.mount('#app')