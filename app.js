const {createApp} = Vue

const afterSchool = createApp({


    data(){
        return{
            sitename: "After School Classes",

            // address of our Express server (change it to the Render link later)
            apiUrl: "http://localhost:3000",

            // all the lessons, filled by fetchLessons()
            lessons: [],

            // which attribute to sort by, and in which order
            sortBy: "topic",
            sortOrder: "ascending",

            // the lessons the user added to the cart
            cart: [],

            // true = lesson page, false = cart page
            showLessons: true,

            // what the user types in the checkout form
            order: {
                name: "",
                phone: ""
            }
        }
    },

    // computed: values that Vue recalculates automatically when something changes
    computed:{
        // the lessons in the order chosen by the user
        sortedLessons: function(){
            var attribute = this.sortBy;
            var order = this.sortOrder;

            // compare two lessons: returns 1, -1 or 0
            function compare(a, b){
                var first = a[attribute];
                var second = b[attribute];

                // text is compared in lower case so "art" and "Art" are equal
                if (typeof first === "string") {
                    first = first.toLowerCase();
                    second = second.toLowerCase();
                }

                var result = 0;
                if (first > second) result = 1;
                if (first < second) result = -1;

                // descending order = flip the result
                if (order === "descending") result = result * -1;

                return result;
            }

            // slice() makes a copy, so the original lessons list is not changed
            return this.lessons.slice().sort(compare);
        },

        // the name must be letters only (spaces are allowed between the words)
        nameValid: function(){
            return /^[A-Za-z ]+$/.test(this.order.name.trim());
        },

        // the phone must be numbers only
        phoneValid: function(){
            return /^[0-9]+$/.test(this.order.phone);
        },

        // the Checkout button works only when both are valid
        checkoutValid: function(){
            return this.nameValid && this.phoneValid;
        }
    },

    // created() runs once when the page opens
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
        },

        // Add to Cart: one space less, and the lesson goes into the cart
        addToCart(lesson){
            lesson.space = lesson.space - 1;
            this.cart.push(lesson);
        },

        // Remove: the space goes back to the lesson, and the row leaves the cart
        removeFromCart(index){
            var lesson = this.cart[index];
            lesson.space = lesson.space + 1;
            this.cart.splice(index, 1);

            // an empty cart has nothing to show, so go back to the lesson page
            if (this.cart.length === 0) {
                this.showLessons = true;
            }
        },

        // Cart button: switch between the lesson page and the cart page
        toggleCart(){
            this.showLessons = !this.showLessons;
        }
    }
})

// connect the Vue app to the div with id="app"
afterSchool.mount('#app')
