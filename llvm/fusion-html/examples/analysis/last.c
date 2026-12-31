int last_c(int limit) {
    int i = 0;
    for (;;) {
        int next = i + 1;
        if (next >= limit) return i;
        i = next;
    }
}
